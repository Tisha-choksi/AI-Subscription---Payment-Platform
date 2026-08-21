import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthProvider, Role } from '@subflow/database';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { RegisterDto } from './dto/register.dto';
import { generateRawToken, hashToken } from './utils/token.util';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private email: EmailService,
  ) {}

  private signAccessToken(user: { id: string; email: string; role: Role }) {
    return this.jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      { expiresIn: ACCESS_TOKEN_TTL },
    );
  }

  private async issueRefreshToken(userId: string, meta: RequestMeta) {
    const rawToken = generateRawToken();
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    });
    return rawToken;
  }

  private async issueTokenPair(
    user: { id: string; email: string; role: Role },
    meta: RequestMeta,
  ) {
    const accessToken = this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id, meta);
    return { accessToken, refreshToken };
  }

  async register(dto: RegisterDto, meta: RequestMeta) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: passwordHash,
        name: dto.name,
        provider: AuthProvider.LOCAL,
      },
    });

    await this.prisma.auditLog.create({
      data: { userId: user.id, action: 'USER_REGISTERED' },
    });

    const verifyToken = generateRawToken();
    await this.prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(verifyToken),
        expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
      },
    });
    await this.email.sendVerificationEmail(user.email, verifyToken);

    const tokens = await this.issueTokenPair(user, meta);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async validateLocalUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      return null;
    }
    return user;
  }

  async login(user: { id: string; email: string; role: Role }, meta: RequestMeta) {
    await this.prisma.loginHistory.create({
      data: { userId: user.id, success: true, ipAddress: meta.ipAddress, userAgent: meta.userAgent },
    });
    const tokens = await this.issueTokenPair(user, meta);
    return tokens;
  }

  async recordFailedLogin(email: string, meta: RequestMeta) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return;
    await this.prisma.loginHistory.create({
      data: { userId: user.id, success: false, ipAddress: meta.ipAddress, userAgent: meta.userAgent },
    });
  }

  async validateGoogleUser(profile: { googleId: string; email?: string; name?: string; avatar?: string }) {
    if (!profile.email) throw new UnauthorizedException('Google account has no email');

    let user = await this.prisma.user.findUnique({ where: { googleId: profile.googleId } });
    if (!user) {
      user = await this.prisma.user.findUnique({ where: { email: profile.email } });
      if (user) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { googleId: profile.googleId, provider: AuthProvider.GOOGLE },
        });
      } else {
        user = await this.prisma.user.create({
          data: {
            email: profile.email,
            name: profile.name,
            avatar: profile.avatar,
            googleId: profile.googleId,
            provider: AuthProvider.GOOGLE,
            isEmailVerified: true,
          },
        });
        await this.prisma.auditLog.create({
          data: { userId: user.id, action: 'USER_REGISTERED_GOOGLE' },
        });
      }
    }
    return user;
  }

  async refresh(rawToken: string, meta: RequestMeta) {
    const tokenHash = hashToken(rawToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokenPair(existing.user, meta);
  }

  async logout(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return; // don't reveal account existence

    const rawToken = generateRawToken();
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });
    await this.email.sendPasswordResetEmail(user.email, rawToken);
  }

  async resetPassword(rawToken: string, newPassword: string) {
    const tokenHash = hashToken(rawToken);
    const resetToken = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: resetToken.userId }, data: { password: passwordHash } }),
      this.prisma.passwordResetToken.update({ where: { id: resetToken.id }, data: { usedAt: new Date() } }),
      this.prisma.refreshToken.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.prisma.auditLog.create({
      data: { userId: resetToken.userId, action: 'PASSWORD_RESET' },
    });
  }

  async verifyEmail(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    const verifyToken = await this.prisma.emailVerificationToken.findUnique({ where: { tokenHash } });

    if (!verifyToken || verifyToken.usedAt || verifyToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired verification token');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: verifyToken.userId }, data: { isEmailVerified: true } }),
      this.prisma.emailVerificationToken.update({ where: { id: verifyToken.id }, data: { usedAt: new Date() } }),
    ]);
  }

  sanitizeUser(user: Record<string, any>) {
    const { password, ...rest } = user;
    return rest;
  }
}
