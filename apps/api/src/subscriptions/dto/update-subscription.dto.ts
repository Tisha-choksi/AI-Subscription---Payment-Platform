import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsIn, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { BillingCycle, SubscriptionCategory } from '@subflow/database';
import { CURRENCIES } from '../../common/constants/currencies';

export class UpdateSubscriptionDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  planName?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  price?: number;

  @IsOptional()
  @IsIn(CURRENCIES)
  currency?: string;

  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @IsOptional()
  @IsEnum(SubscriptionCategory)
  category?: SubscriptionCategory;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  nextPaymentDate?: Date;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
