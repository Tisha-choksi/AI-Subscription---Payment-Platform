import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SubscriptionStatus } from '@subflow/database';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { ListSubscriptionsDto } from './dto/list-subscriptions.dto';
import { toMonthlyAmount } from './utils/billing-cycle.util';

const UPCOMING_WINDOW_DAYS = 7;

@Injectable()
export class SubscriptionsService {
  constructor(private prisma: PrismaService) {}

  create(userId: string, dto: CreateSubscriptionDto) {
    return this.prisma.subscription.create({
      data: { ...dto, userId },
    });
  }

  findAll(userId: string, filters: ListSubscriptionsDto) {
    return this.prisma.subscription.findMany({
      where: { userId, status: filters.status, category: filters.category },
      orderBy: { nextPaymentDate: 'asc' },
    });
  }

  private async findOwned(userId: string, id: string) {
    const subscription = await this.prisma.subscription.findFirst({ where: { id, userId } });
    if (!subscription) throw new NotFoundException('Subscription not found');
    return subscription;
  }

  async findOne(userId: string, id: string) {
    return this.findOwned(userId, id);
  }

  async update(userId: string, id: string, dto: UpdateSubscriptionDto) {
    await this.findOwned(userId, id);
    return this.prisma.subscription.update({ where: { id }, data: dto });
  }

  async pause(userId: string, id: string) {
    const subscription = await this.findOwned(userId, id);
    if (subscription.status !== SubscriptionStatus.ACTIVE) {
      throw new BadRequestException('Only active subscriptions can be paused');
    }
    return this.prisma.subscription.update({
      where: { id },
      data: { status: SubscriptionStatus.PAUSED, pausedAt: new Date() },
    });
  }

  async resume(userId: string, id: string) {
    const subscription = await this.findOwned(userId, id);
    if (subscription.status !== SubscriptionStatus.PAUSED) {
      throw new BadRequestException('Only paused subscriptions can be resumed');
    }
    return this.prisma.subscription.update({
      where: { id },
      data: { status: SubscriptionStatus.ACTIVE, pausedAt: null },
    });
  }

  async cancel(userId: string, id: string) {
    const subscription = await this.findOwned(userId, id);
    if (subscription.status === SubscriptionStatus.CANCELLED) {
      throw new BadRequestException('Subscription is already cancelled');
    }
    return this.prisma.subscription.update({
      where: { id },
      data: { status: SubscriptionStatus.CANCELLED, cancelledAt: new Date() },
    });
  }

  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    await this.prisma.subscription.delete({ where: { id } });
    return { success: true };
  }

  async dashboardStats(userId: string) {
    const subscriptions = await this.prisma.subscription.findMany({ where: { userId } });

    const active = subscriptions.filter((s) => s.status === SubscriptionStatus.ACTIVE);
    const cancelled = subscriptions.filter((s) => s.status === SubscriptionStatus.CANCELLED);

    // Subscriptions can be priced in different currencies; summing them without
    // conversion would be meaningless, so spending totals only cover the
    // currency most of the user's active subscriptions are actually priced in.
    const currency = this.primaryCurrency(active);
    const sameCurrency = active.filter((s) => s.currency === currency);

    const monthlySpending = sameCurrency.reduce(
      (sum, s) => sum + toMonthlyAmount(Number(s.price), s.billingCycle),
      0,
    );

    const now = new Date();
    const upcomingWindowEnd = new Date(now);
    upcomingWindowEnd.setDate(upcomingWindowEnd.getDate() + UPCOMING_WINDOW_DAYS);
    const upcomingPayments = active
      .filter((s) => s.nextPaymentDate >= now && s.nextPaymentDate <= upcomingWindowEnd)
      .sort((a, b) => a.nextPaymentDate.getTime() - b.nextPaymentDate.getTime());

    const mostExpensive = sameCurrency.reduce<(typeof active)[number] | null>((max, s) => {
      const monthly = toMonthlyAmount(Number(s.price), s.billingCycle);
      const maxMonthly = max ? toMonthlyAmount(Number(max.price), max.billingCycle) : -Infinity;
      return monthly > maxMonthly ? s : max;
    }, null);

    return {
      currency,
      monthlySpending: Math.round(monthlySpending * 100) / 100,
      yearlySpending: Math.round(monthlySpending * 12 * 100) / 100,
      activeCount: active.length,
      cancelledCount: cancelled.length,
      upcomingPayments,
      mostExpensive,
    };
  }

  private primaryCurrency(active: { currency: string }[]): string {
    if (active.length === 0) return 'INR';
    const counts = new Map<string, number>();
    for (const s of active) counts.set(s.currency, (counts.get(s.currency) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }
}
