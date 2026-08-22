import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async sendVerificationEmail(to: string, token: string) {
    const link = `${process.env.WEB_URL ?? 'http://localhost:3000'}/verify-email?token=${token}`;
    this.logger.log(`[dev] Verification email to ${to}: ${link}`);
  }

  async sendPasswordResetEmail(to: string, token: string) {
    const link = `${process.env.WEB_URL ?? 'http://localhost:3000'}/reset-password?token=${token}`;
    this.logger.log(`[dev] Password reset email to ${to}: ${link}`);
  }
}
