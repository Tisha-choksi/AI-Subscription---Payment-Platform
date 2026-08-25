"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BILLING_CYCLES, SUBSCRIPTION_CATEGORIES } from "@/lib/subscription-types";
import type { SubscriptionInput } from "@/hooks/use-subscriptions";

const CATEGORY_LABELS: Record<string, string> = {
  ENTERTAINMENT: "Entertainment",
  PRODUCTIVITY: "Productivity",
  CLOUD: "Cloud",
  EDUCATION: "Education",
  FITNESS: "Fitness",
  SOFTWARE: "Software",
  NEWS: "News",
  GAMING: "Gaming",
  OTHER: "Other",
};

const CYCLE_LABELS: Record<string, string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  YEARLY: "Yearly",
};

export interface SubscriptionFormValues {
  name: string;
  planName: string;
  price: string;
  currency: string;
  billingCycle: string;
  category: string;
  nextPaymentDate: string;
  notes: string;
}

const DEFAULT_VALUES: SubscriptionFormValues = {
  name: "",
  planName: "",
  price: "",
  currency: "INR",
  billingCycle: "MONTHLY",
  category: "OTHER",
  nextPaymentDate: "",
  notes: "",
};

interface Props {
  initialValues?: Partial<SubscriptionFormValues>;
  submitLabel: string;
  onSubmit: (input: SubscriptionInput) => Promise<unknown>;
}

export function SubscriptionForm({ initialValues, submitLabel, onSubmit }: Props) {
  const [form, setForm] = useState<SubscriptionFormValues>({ ...DEFAULT_VALUES, ...initialValues });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        name: form.name,
        planName: form.planName || undefined,
        price: Number(form.price),
        currency: form.currency,
        billingCycle: form.billingCycle as SubscriptionInput["billingCycle"],
        category: form.category as SubscriptionInput["category"],
        nextPaymentDate: new Date(form.nextPaymentDate).toISOString(),
        notes: form.notes || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          required
          placeholder="Netflix"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="planName">Plan</Label>
        <Input
          id="planName"
          placeholder="Premium"
          value={form.planName}
          onChange={(e) => setForm({ ...form, planName: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="price">Price</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            required
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            value={form.currency}
            onChange={(e) => setForm({ ...form, currency: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Billing cycle</Label>
          <Select
            value={form.billingCycle}
            onValueChange={(value) => value && setForm({ ...form, billingCycle: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BILLING_CYCLES.map((cycle) => (
                <SelectItem key={cycle} value={cycle}>
                  {CYCLE_LABELS[cycle]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={form.category} onValueChange={(value) => value && setForm({ ...form, category: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUBSCRIPTION_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="nextPaymentDate">Next payment date</Label>
        <Input
          id="nextPaymentDate"
          type="date"
          required
          value={form.nextPaymentDate}
          onChange={(e) => setForm({ ...form, nextPaymentDate: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Input
          id="notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
