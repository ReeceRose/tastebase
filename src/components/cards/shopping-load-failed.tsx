"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonVariant } from "@/lib/types";

interface ShoppingLoadFailedProps {
  backHref: string;
  backLabel: string;
}

export function ShoppingLoadFailed({
  backHref,
  backLabel,
}: ShoppingLoadFailedProps) {
  const router = useRouter();
  const [isRetrying, startRetrying] = useTransition();

  return (
    <div role="alert">
      <EmptyState
        title="The shopping list didn't load"
        description="Anything you ticked is still saved on this device."
        action={
          <>
            <Button
              disabled={isRetrying}
              onClick={() => startRetrying(() => router.refresh())}
            >
              {isRetrying ? "Trying…" : "Try again"}
            </Button>
            <Button variant={ButtonVariant.OUTLINE} asChild>
              <Link href={backHref}>{backLabel}</Link>
            </Button>
          </>
        }
      />
    </div>
  );
}
