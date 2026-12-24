"use client";

import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { NavCount } from "@/components/navigation/nav-count";
import {
  BROWSE_NAV,
  isNavItemActive,
  MOBILE_TABS,
  QUICK_PICKS,
} from "@/components/navigation/nav-items";
import { Chip } from "@/components/ui/chip";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { NavCounts } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MobileBrowseSheetProps {
  counts: Promise<NavCounts>;
  triggerClassName: string;
}

export function MobileBrowseSheet({
  counts,
  triggerClassName,
}: MobileBrowseSheetProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const onTab = MOBILE_TABS.some((item) => isNavItemActive(item, pathname));
  const highlighted =
    open ||
    (!onTab && BROWSE_NAV.some((item) => isNavItemActive(item, pathname)));
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className={cn(
          triggerClassName,
          highlighted ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <LayoutGrid
          className={cn("size-[22px]", highlighted && "fill-foreground/15")}
          strokeWidth={highlighted ? 2.5 : 2}
        />
        Browse
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] gap-5 overflow-y-auto rounded-t-hero px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <SheetTitle>Browse</SheetTitle>
        <SheetDescription className="sr-only">
          Every page in Tastebase.
        </SheetDescription>
        <nav aria-label="All pages" className="grid grid-cols-2 gap-2">
          {BROWSE_NAV.map((item) => {
            const active = isNavItemActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 items-center gap-3 rounded-control px-4 font-semibold outline-none transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring",
                  active
                    ? "bg-foreground text-background"
                    : "bg-muted hover:bg-muted/70",
                )}
              >
                <item.icon aria-hidden className="size-5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                {item.countKey && (
                  <Suspense
                    fallback={<Skeleton className="h-4 w-5 rounded-full" />}
                  >
                    <NavCount counts={counts} countKey={item.countKey} />
                  </Suspense>
                )}
              </Link>
            );
          })}
        </nav>
        <nav aria-label="Quick picks">
          <p className="pb-2 text-caption text-muted-foreground">Quick picks</p>
          <ul className="flex flex-wrap gap-2">
            {QUICK_PICKS.map((pick) => (
              <li key={pick.href}>
                <Chip className="min-h-11" asChild>
                  <Link href={pick.href} onClick={close}>
                    {pick.title}
                  </Link>
                </Chip>
              </li>
            ))}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
