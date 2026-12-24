"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { setMenuTaskDone } from "@/lib/server-actions/menu-task-actions";
import type { HomeMenu } from "@/lib/types/home-types";
import { cn } from "@/lib/utils";
import { formatClock, formatCountdown } from "@/lib/utils/menus";
import { swatchClasses } from "@/lib/utils/swatches";

interface NextMenuStripProps {
  menu: HomeMenu;
}

export function NextMenuStrip({ menu }: NextMenuStripProps) {
  const headingId = useId();
  const taskId = useId();
  const [tasks] = useState(menu.tasks);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [, startSaving] = useTransition();

  const markDone = (id: string, done: boolean) =>
    setDoneIds((current) =>
      done ? [...current, id] : current.filter((item) => item !== id),
    );

  const toggle = (id: string, done: boolean) => {
    markDone(id, done);
    startSaving(async () => {
      const result = await setMenuTaskDone(menu.id, id, done).catch(() => null);
      if (result?.success) return;
      markDone(id, !done);
      toast.error(result?.error ?? "That didn't save. Try again.");
    });
  };

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-tile bg-card px-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2
          id={headingId}
          className="flex min-w-0 items-center gap-2.5 font-extrabold"
        >
          <span
            aria-hidden
            className={cn(
              "size-3.5 shrink-0 rounded-full",
              swatchClasses(menu.swatch).bg,
            )}
          />
          <Link
            href={`/menus/${menu.slug}`}
            className="min-w-0 rounded-sm wrap-break-word underline decoration-2 decoration-transparent underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {menu.title}
          </Link>
        </h2>
        <p className="text-meta text-muted-foreground">
          {menu.isOwner ? "" : `${menu.ownerName}'s menu · `}
          {formatCountdown(menu.eventDate, menu.today)}
        </p>
      </div>
      {tasks.length > 0 && (
        <div className="mt-2">
          <p className="text-meta text-muted-foreground">To do today</p>
          <ul>
            {tasks.map((task) => {
              const done = doneIds.includes(task.id);
              const text = task.time
                ? `${formatClock(task.time)} · ${task.label}`
                : task.label;
              return (
                <li key={task.id}>
                  {menu.isOwner ? (
                    <label
                      htmlFor={`${taskId}-${task.id}`}
                      className="flex min-h-11 cursor-pointer items-center gap-3"
                    >
                      <Checkbox
                        id={`${taskId}-${task.id}`}
                        checked={done}
                        onCheckedChange={(checked) =>
                          toggle(task.id, checked === true)
                        }
                      />
                      <span
                        className={cn(
                          "min-w-0 wrap-break-word",
                          done && "text-muted-foreground line-through",
                        )}
                      >
                        {text}
                      </span>
                    </label>
                  ) : (
                    <p className="py-1.5 wrap-break-word">{text}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
