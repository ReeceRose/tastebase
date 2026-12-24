"use client";

import Link, { useLinkStatus } from "next/link";
import { Button } from "@/components/ui/button";
import { ButtonVariant } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MorePicksLinkProps {
  href: string;
  label: string;
}

function PendingLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return (
    <span className={cn("transition-opacity", pending && "opacity-50")}>
      {label}
    </span>
  );
}

export function MorePicksLink({ href, label }: MorePicksLinkProps) {
  return (
    <Button
      variant={ButtonVariant.OUTLINE}
      className="w-full sm:w-auto"
      asChild
    >
      <Link href={href} replace scroll={false} prefetch={false}>
        <PendingLabel label={label} />
      </Link>
    </Button>
  );
}
