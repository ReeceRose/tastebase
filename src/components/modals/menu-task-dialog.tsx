"use client";

import { AlertTriangle } from "lucide-react";
import {
  type FormEvent,
  useEffect,
  useId,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deleteMenuTask,
  saveMenuTask,
} from "@/lib/server-actions/menu-task-actions";
import { ButtonVariant } from "@/lib/types";
import type { MenuDish, MenuTask } from "@/lib/types/menu-types";
import { cn } from "@/lib/utils";
import {
  dayOffsetLabel,
  formatShortMenuDate,
  MENU_TASK_LABEL_MAX,
  shiftDay,
} from "@/lib/utils/menus";

interface MenuTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menuId: string;
  eventDate: string;
  task: MenuTask | null;
  dishes: MenuDish[];
  tasks: MenuTask[];
}

const NO_DISH = "none";

function stepsInOtherTasks(
  dishId: string,
  tasks: MenuTask[],
  editingId: string | null,
): Map<number, string> {
  const covered = new Map<number, string>();
  for (const other of tasks) {
    if (other.itemId !== dishId || other.id === editingId) continue;
    for (const number of other.stepNumbers) {
      if (!covered.has(number)) covered.set(number, other.label);
    }
  }
  return covered;
}

function fullyPlannedDishIds(
  dishes: MenuDish[],
  tasks: MenuTask[],
  editingId: string | null,
): Set<string> {
  const planned = new Set<string>();
  for (const dish of dishes) {
    if (dish.steps.length === 0) continue;
    const covered = stepsInOtherTasks(dish.id, tasks, editingId);
    if (dish.steps.every((step) => covered.has(step.number)))
      planned.add(dish.id);
  }
  return planned;
}

function dishStepsNote(dish: MenuDish): string {
  if (!dish.recipeId)
    return `${dish.title} isn't linked to a recipe, so there are no steps to tick. Edit the dish on the menu to link one.`;
  if (!dish.recipeSlug)
    return `The recipe for ${dish.title} was deleted or isn't shared with you, so its steps can't be shown.`;
  return `The recipe for ${dish.title} has no steps yet.`;
}

function dishOptionHint(dish: MenuDish): string {
  if (!dish.recipeId) return "no recipe";
  if (dish.steps.length === 0) return "no steps";
  return dish.steps.length === 1 ? "1 step" : `${dish.steps.length} steps`;
}
const DAY_OFFSETS = [0, -1, -2, -3, -4, -5, -6, -7];

export function MenuTaskDialog({
  open,
  onOpenChange,
  menuId,
  eventDate,
  task,
  dishes,
  tasks,
}: MenuTaskDialogProps) {
  const labelId = useId();
  const timeId = useId();
  const durationId = useId();
  const stepsId = useId();
  const [label, setLabel] = useState("");
  const [dayOffset, setDayOffset] = useState("0");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState("");
  const [dishId, setDishId] = useState(NO_DISH);
  const [steps, setSteps] = useState<number[]>([]);
  const [isSaving, startSaving] = useTransition();

  useEffect(() => {
    if (!open) return;
    setLabel(task?.label ?? "");
    setDayOffset(String(task?.dayOffset ?? 0));
    setTime(task?.time ?? "");
    setDuration(task?.durationMinutes?.toString() ?? "");
    setDishId(task?.itemId ?? NO_DISH);
    setSteps(task?.stepNumbers ?? []);
  }, [open, task]);

  const dish = dishes.find((item) => item.id === dishId) ?? null;
  const planned = fullyPlannedDishIds(dishes, tasks, task?.id ?? null);
  const coveredElsewhere = dish
    ? stepsInOtherTasks(dish.id, tasks, task?.id ?? null)
    : new Map<number, string>();
  const dishOptions = [
    ...dishes.filter((item) => !planned.has(item.id)),
    ...dishes.filter((item) => planned.has(item.id)),
  ];
  const offsets = DAY_OFFSETS.includes(Number(dayOffset))
    ? DAY_OFFSETS
    : [...DAY_OFFSETS, Number(dayOffset)].sort((a, b) => b - a);

  const toggleStep = (number: number, checked: boolean) =>
    setSteps((current) =>
      checked
        ? [...current, number].sort((a, b) => a - b)
        : current.filter((n) => n !== number),
    );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!label.trim()) return;
    const minutes = parseInt(duration, 10);
    startSaving(async () => {
      const result = await saveMenuTask(menuId, {
        id: task?.id ?? null,
        itemId: dish?.id ?? null,
        label,
        dayOffset: parseInt(dayOffset, 10),
        time: time || null,
        durationMinutes: Number.isNaN(minutes) ? null : minutes,
        stepNumbers: dish ? steps : [],
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  const remove = () => {
    if (!task) return;
    startSaving(async () => {
      const result = await deleteMenuTask(menuId, task.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={submit} className="min-w-0 space-y-5">
          <DialogHeader>
            <DialogTitle>{task ? "Edit task" : "Add a task"}</DialogTitle>
            <DialogDescription>
              Link it to the recipe steps it covers, so you can see what's left.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={labelId}>Task</Label>
            <Input
              id={labelId}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Make the gravy base"
              maxLength={MENU_TASK_LABEL_MAX}
              autoComplete="off"
              autoFocus
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div className="space-y-2">
              <Label>Day</Label>
              <Select value={dayOffset} onValueChange={setDayOffset}>
                <SelectTrigger aria-label="Day" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {offsets.map((offset) => (
                    <SelectItem key={offset} value={String(offset)}>
                      {dayOffsetLabel(offset)} ·{" "}
                      {formatShortMenuDate(shiftDay(eventDate, offset))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={timeId}>
                Time{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id={timeId}
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className="w-[140px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={durationId}>Minutes</Label>
              <Input
                id={durationId}
                type="number"
                inputMode="numeric"
                min={1}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                placeholder="45"
                className="w-24"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>
              Dish{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Select
              value={dishId}
              onValueChange={(value) => {
                setDishId(value);
                setSteps([]);
              }}
            >
              <SelectTrigger aria-label="Dish" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_DISH}>Not for one dish</SelectItem>
                {dishOptions.map((item) =>
                  planned.has(item.id) ? (
                    <SelectItem
                      key={item.id}
                      value={item.id}
                      className="text-muted-foreground"
                    >
                      {item.title} · all steps in tasks
                    </SelectItem>
                  ) : (
                    <SelectItem key={item.id} value={item.id}>
                      {item.title}{" "}
                      <span className="text-muted-foreground">
                        · {dishOptionHint(item)}
                      </span>
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
            <p className="text-meta text-muted-foreground">
              Pick a dish from this menu, then tick the recipe steps this task
              covers.
            </p>
          </div>
          {dish && dish.steps.length === 0 && (
            <p className="rounded-control bg-muted/60 p-3 text-meta text-muted-foreground">
              {dishStepsNote(dish)}
            </p>
          )}
          {dish && dish.steps.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">
                Steps this covers
              </legend>
              {task?.stepsChanged && task.itemId === dish.id && (
                <p className="flex items-center gap-1.5 text-meta font-semibold text-destructive">
                  <AlertTriangle className="size-3.5" />
                  The recipe changed since you picked these. Check them and
                  save.
                </p>
              )}
              <ul className="relative max-h-72 space-y-1 overflow-y-auto rounded-control bg-muted/60 p-2">
                {dish.steps.map((step) => {
                  const otherTask = steps.includes(step.number)
                    ? null
                    : (coveredElsewhere.get(step.number) ?? null);
                  return (
                    <li
                      key={step.number}
                      className={cn(
                        "flex items-start gap-3 rounded-control p-2",
                        otherTask
                          ? "text-muted-foreground"
                          : "hover:bg-background",
                      )}
                    >
                      <Checkbox
                        id={`${stepsId}-${step.number}`}
                        checked={
                          otherTask !== null || steps.includes(step.number)
                        }
                        disabled={otherTask !== null}
                        onCheckedChange={(checked) =>
                          toggleStep(step.number, checked === true)
                        }
                        className="mt-0.5"
                      />
                      <label
                        htmlFor={`${stepsId}-${step.number}`}
                        className={cn(
                          "text-meta",
                          otherTask ? "cursor-default" : "cursor-pointer",
                        )}
                      >
                        <span className="font-semibold">{step.number}.</span>{" "}
                        {otherTask && (
                          <span className="font-semibold">
                            In “{otherTask}”
                          </span>
                        )}
                        <span className="line-clamp-3">{step.text}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            {task ? (
              <Button
                type="button"
                variant={ButtonVariant.GHOST}
                onClick={remove}
                disabled={isSaving}
                className="text-destructive"
              >
                Delete task
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant={ButtonVariant.OUTLINE}
                onClick={() => onOpenChange(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving || !label.trim()}>
                {isSaving ? "Saving…" : task ? "Save" : "Add task"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
