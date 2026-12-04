"use client";

import { AlertTriangle, Pencil, Plus, UtensilsCrossed } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { MenuTaskDialog } from "@/components/modals/menu-task-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Panel } from "@/components/ui/panel";
import { setMenuTaskDone } from "@/lib/server-actions/menu-task-actions";
import { ButtonVariant } from "@/lib/types";
import type { MenuDetail, MenuDish, MenuTask } from "@/lib/types/menu-types";
import { cn } from "@/lib/utils";
import {
  buildTimeline,
  dayOffsetLabel,
  formatClock,
  formatDuration,
  formatShortMenuDate,
  formatStepNumbers,
  menuDishes,
  stepGaps,
} from "@/lib/utils/menus";

interface MenuTimelineProps {
  menu: MenuDetail;
}

interface TaskEditor {
  task: MenuTask | null;
}

interface TaskDone {
  id: string;
  done: boolean;
}

interface TaskRowProps {
  task: MenuTask;
  dish: MenuDish | null;
  canEdit: boolean;
  onToggle: (done: boolean) => void;
  onEdit: () => void;
}

function TaskRow({ task, dish, canEdit, onToggle, onEdit }: TaskRowProps) {
  const meta = [
    dish?.title,
    task.stepNumbers.length > 0 ? formatStepNumbers(task.stepNumbers) : null,
    task.durationMinutes ? formatDuration(task.durationMinutes) : null,
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 rounded-control py-2.5 pr-1 pl-2 hover:bg-muted/60">
      <Checkbox
        checked={task.done}
        disabled={!canEdit}
        onCheckedChange={(checked) => onToggle(checked === true)}
        aria-label={`Done: ${task.label}`}
        className="mt-0.5"
      />
      <span className="w-[68px] shrink-0 text-meta font-semibold tabular-nums">
        {task.time ? formatClock(task.time) : "Any time"}
      </span>
      <div
        className={cn(
          "min-w-0 flex-1",
          task.done && "text-muted-foreground line-through",
        )}
      >
        <p className="font-semibold">{task.label}</p>
        {meta.length > 0 && (
          <p className="text-meta text-muted-foreground">{meta.join(" · ")}</p>
        )}
        {task.stepsChanged && (
          <p className="mt-1 flex items-center gap-1.5 text-meta font-semibold text-destructive no-underline">
            <AlertTriangle className="size-3.5" />
            The recipe changed. Check these steps.
          </p>
        )}
      </div>
      {canEdit && (
        <Button
          variant={ButtonVariant.GHOST}
          size="icon-sm"
          aria-label={`Edit ${task.label}`}
          onClick={onEdit}
        >
          <Pencil className="size-4" />
        </Button>
      )}
    </li>
  );
}

export function MenuTimeline({ menu }: MenuTimelineProps) {
  const [editor, setEditor] = useState<TaskEditor | null>(null);
  const [, startTransition] = useTransition();
  const [tasks, setDone] = useOptimistic(
    menu.tasks,
    (current, change: TaskDone) =>
      current.map((task) =>
        task.id === change.id ? { ...task, done: change.done } : task,
      ),
  );
  const dishes = menuDishes(menu.courses);
  const dishById = new Map(dishes.map((dish) => [dish.id, dish]));
  const days = buildTimeline(menu.eventDate, menu.courses, tasks);
  const gaps = stepGaps(menu.courses, tasks);

  const toggle = (task: MenuTask, done: boolean) =>
    startTransition(async () => {
      setDone({ id: task.id, done });
      const result = await setMenuTaskDone(menu.id, task.id, done);
      if (!result.success) toast.error(result.error);
    });

  return (
    <Panel
      title="Prep plan"
      action={
        menu.isOwner ? (
          <Button
            variant={ButtonVariant.OUTLINE}
            size="sm"
            onClick={() => setEditor({ task: null })}
          >
            <Plus className="size-4" />
            Add a task
          </Button>
        ) : null
      }
    >
      {tasks.length === 0 && (
        <p className="mb-4 text-muted-foreground">
          Nothing planned yet. Add tasks for what can be made ahead, like a
          sauce the day before, and link them to the recipe steps they cover.
        </p>
      )}
      <div className="space-y-5">
        {days.map((day) => {
          const entries = [
            ...day.tasks.map((task) => ({
              key: task.id,
              time: task.time,
              task,
              serve: null,
            })),
            ...day.serveMarkers.map((serve) => ({
              key: `serve-${serve.courseId}`,
              time: serve.time,
              task: null,
              serve,
            })),
          ].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
          if (entries.length === 0) return null;
          return (
            <section key={day.dayOffset} className="space-y-1">
              <h3 className="flex flex-wrap items-baseline gap-x-2 border-b-2 border-foreground pb-1.5">
                <span className="text-heading">
                  {formatShortMenuDate(day.date)}
                </span>
                <span className="text-meta text-muted-foreground">
                  {dayOffsetLabel(day.dayOffset)}
                </span>
              </h3>
              <ul className="space-y-0.5">
                {entries.map((entry) =>
                  entry.task ? (
                    <TaskRow
                      key={entry.key}
                      task={entry.task}
                      dish={
                        entry.task.itemId
                          ? (dishById.get(entry.task.itemId) ?? null)
                          : null
                      }
                      canEdit={menu.isOwner}
                      onToggle={(done) =>
                        entry.task && toggle(entry.task, done)
                      }
                      onEdit={() => setEditor({ task: entry.task })}
                    />
                  ) : entry.serve ? (
                    <li
                      key={entry.key}
                      className="flex items-center gap-3 rounded-control bg-accent/25 py-2 pl-2"
                    >
                      <UtensilsCrossed className="size-4 shrink-0" />
                      <span className="w-[68px] shrink-0 text-meta font-semibold tabular-nums">
                        {formatClock(entry.serve.time)}
                      </span>
                      <span className="font-semibold">
                        {entry.serve.label} served
                      </span>
                    </li>
                  ) : null,
                )}
              </ul>
            </section>
          );
        })}
      </div>
      {gaps.length > 0 && (
        <div className="mt-6 rounded-control bg-muted/60 p-4">
          <h3 className="text-sm font-semibold">Not in the plan yet</h3>
          <ul className="mt-2 space-y-1 text-meta">
            {gaps.map((gap) => (
              <li key={gap.dishId}>
                <span className="font-semibold">{gap.title}</span>
                <span className="text-muted-foreground">
                  {" "}
                  {gap.planned
                    ? formatStepNumbers(gap.missing)
                    : "no tasks yet"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {menu.isOwner && (
        <MenuTaskDialog
          open={editor !== null}
          onOpenChange={(open) => !open && setEditor(null)}
          menuId={menu.id}
          eventDate={menu.eventDate}
          task={editor?.task ?? null}
          dishes={dishes}
          tasks={tasks}
        />
      )}
    </Panel>
  );
}
