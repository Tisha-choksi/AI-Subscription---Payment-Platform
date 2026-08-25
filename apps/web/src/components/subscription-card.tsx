"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useCancelSubscription,
  useDeleteSubscription,
  usePauseSubscription,
  useResumeSubscription,
} from "@/hooks/use-subscriptions";
import type { Subscription } from "@/lib/subscription-types";

const STATUS_VARIANT: Record<Subscription["status"], "default" | "secondary" | "destructive"> = {
  ACTIVE: "default",
  PAUSED: "secondary",
  CANCELLED: "destructive",
};

export function SubscriptionCard({ subscription }: { subscription: Subscription }) {
  const pause = usePauseSubscription();
  const resume = useResumeSubscription();
  const cancel = useCancelSubscription();
  const remove = useDeleteSubscription();

  const isBusy = pause.isPending || resume.isPending || cancel.isPending || remove.isPending;

  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 py-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium">{subscription.name}</p>
            <Badge variant={STATUS_VARIANT[subscription.status]}>{subscription.status}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {subscription.planName ? `${subscription.planName} · ` : ""}
            {subscription.currency} {Number(subscription.price).toFixed(2)} / {subscription.billingCycle.toLowerCase()}
          </p>
          <p className="text-xs text-muted-foreground">
            Next payment: {new Date(subscription.nextPaymentDate).toLocaleDateString()} · {subscription.category}
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <Link
            href={`/subscriptions/${subscription.id}/edit`}
            className={buttonVariants({ size: "sm", variant: "ghost" })}
          >
            Edit
          </Link>
          {subscription.status === "ACTIVE" && (
            <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => pause.mutate(subscription.id)}>
              Pause
            </Button>
          )}
          {subscription.status === "PAUSED" && (
            <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => resume.mutate(subscription.id)}>
              Resume
            </Button>
          )}
          {subscription.status !== "CANCELLED" && (
            <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => cancel.mutate(subscription.id)}>
              Cancel
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive"
            disabled={isBusy}
            onClick={() => {
              if (confirm(`Delete ${subscription.name}? This can't be undone.`)) {
                remove.mutate(subscription.id);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
