"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { MenuDishDialog } from "@/components/modals/menu-dish-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import {
  addMenuCourse,
  removeMenuCourse,
  setCourseServeTime,
} from "@/lib/server-actions/menu-item-actions";
import type { ServerActionResult } from "@/lib/server-actions/utils";
import { ButtonVariant } from "@/lib/types";
import type { MenuCourse, MenuDetail, MenuDish } from "@/lib/types/menu-types";
import { cn } from "@/lib/utils";
import {
  courseLabel,
  formatClock,
  MENU_COURSE_LABELS,
  MENU_COURSE_ORDER,
} from "@/lib/utils/menus";
import { recipeViewHref } from "@/lib/utils/recipe-view";
import { swatchClasses } from "@/lib/utils/swatches";

interface MenuCoursesProps {
  menu: MenuDetail;
}

interface DishEditor {
  courseId: string;
  dish: MenuDish | null;
}

interface ServeTimeProps {
  course: MenuCourse;
}

function ServeTime({ course }: ServeTimeProps) {
  const [value, setValue] = useState(course.serveTime ?? "");
  const [isSaving, startSaving] = useTransition();

  const save = () => {
    const next = value === "" ? null : value;
    if (next === course.serveTime) return;
    startSaving(async () => {
      const result = await setCourseServeTime(course.id, next);
      if (!result.success) toast.error(result.error);
    });
  };

  return (
    <Input
      type="time"
      aria-label={`${courseLabel(course)} serve time`}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onBlur={save}
      disabled={isSaving}
      className="h-9 w-[132px] text-sm"
    />
  );
}

interface DishRowProps {
  dish: MenuDish;
  canEdit: boolean;
  onEdit: () => void;
}

function DishRow({ dish, canEdit, onEdit }: DishRowProps) {
  const classes = swatchClasses(dish.swatch);
  const scaled =
    dish.servings !== null &&
    dish.recipeServings !== null &&
    dish.recipeServings !== dish.servings;
  const servings = [
    dish.servings ? `Serves ${dish.servings}` : null,
    scaled ? `recipe makes ${dish.recipeServings}` : null,
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 rounded-control bg-muted/60 py-3 pr-2 pl-3">
      <span
        aria-hidden
        className={cn("mt-1.5 size-3 shrink-0 rounded-full", classes.bg)}
      />
      <div className="min-w-0 flex-1">
        {dish.recipeSlug ? (
          <Link
            href={recipeViewHref(dish.recipeSlug, {
              servings: scaled ? dish.servings : null,
              units: null,
            })}
            className="font-semibold underline-offset-4 hover:underline"
          >
            {dish.title}
          </Link>
        ) : (
          <span className="font-semibold">{dish.title}</span>
        )}
        {dish.description && (
          <p className="text-meta text-muted-foreground italic">
            {dish.description}
          </p>
        )}
        {servings.length > 0 && (
          <p className="text-caption text-muted-foreground">
            {servings.join(", ")}
          </p>
        )}
      </div>
      {canEdit && (
        <Button
          variant={ButtonVariant.GHOST}
          size="icon-sm"
          aria-label={`Edit ${dish.title}`}
          onClick={onEdit}
        >
          <Pencil className="size-4" />
        </Button>
      )}
    </li>
  );
}

export function MenuCourses({ menu }: MenuCoursesProps) {
  const [editor, setEditor] = useState<DishEditor | null>(null);
  const [removing, setRemoving] = useState<MenuCourse | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const used = new Set(menu.courses.map((course) => course.kind));
  const available = MENU_COURSE_ORDER.filter((kind) => !used.has(kind));

  const run = (action: () => Promise<ServerActionResult<null>>) =>
    startTransition(async () => {
      const result = await action();
      if (!result.success) toast.error(result.error);
    });

  const removeCourse = (course: MenuCourse) => {
    if (course.dishes.length === 0) {
      run(() => removeMenuCourse(course.id));
      return;
    }
    setRemoving(course);
    setRemoveOpen(true);
  };

  const addCourse =
    menu.isOwner && available.length > 0 ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={ButtonVariant.OUTLINE}
            size="sm"
            disabled={isPending}
          >
            <Plus className="size-4" />
            Add a course
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {available.map((kind) => (
            <DropdownMenuItem
              key={kind}
              onSelect={() => run(() => addMenuCourse(menu.id, kind))}
            >
              {MENU_COURSE_LABELS[kind]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  return (
    <Panel title="Menu" action={addCourse}>
      {menu.courses.length === 0 && (
        <p className="text-muted-foreground">
          {menu.isOwner
            ? "Start with a course, then add dishes from your recipes or just by name."
            : "No dishes yet."}
        </p>
      )}
      <div className="space-y-6">
        {menu.courses.map((course) => (
          <section key={course.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-tile">{courseLabel(course)}</h3>
              <div className="flex items-center gap-1">
                {menu.isOwner ? (
                  <>
                    <ServeTime
                      key={course.serveTime ?? "none"}
                      course={course}
                    />
                    <Button
                      variant={ButtonVariant.GHOST}
                      size="icon-sm"
                      aria-label={`Remove ${courseLabel(course)}`}
                      disabled={isPending}
                      onClick={() => removeCourse(course)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </>
                ) : (
                  course.serveTime && (
                    <span className="text-meta text-muted-foreground">
                      Served at {formatClock(course.serveTime)}
                    </span>
                  )
                )}
              </div>
            </div>
            {course.dishes.length > 0 && (
              <ul className="space-y-2">
                {course.dishes.map((dish) => (
                  <DishRow
                    key={dish.id}
                    dish={dish}
                    canEdit={menu.isOwner}
                    onEdit={() => setEditor({ courseId: course.id, dish })}
                  />
                ))}
              </ul>
            )}
            {menu.isOwner && (
              <Button
                variant={ButtonVariant.GHOST}
                size="sm"
                onClick={() => setEditor({ courseId: course.id, dish: null })}
              >
                <Plus className="size-4" />
                Add a dish
              </Button>
            )}
          </section>
        ))}
      </div>
      {menu.isOwner && (
        <MenuDishDialog
          open={editor !== null}
          onOpenChange={(open) => !open && setEditor(null)}
          courseId={editor?.courseId ?? ""}
          dish={editor?.dish ?? null}
          guestCount={menu.guestCount}
        />
      )}
      {removing && (
        <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Remove {courseLabel(removing)}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {removing.dishes.length === 1
                  ? "Its dish comes off the menu too."
                  : `Its ${removing.dishes.length} dishes come off the menu too.`}{" "}
                The recipes stay in your collection.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => run(() => removeMenuCourse(removing.id))}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Remove course
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Panel>
  );
}
