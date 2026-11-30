"use client";

import { BookOpen, X } from "lucide-react";
import {
  type FormEvent,
  useEffect,
  useId,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import { LinkRecipeSearch } from "@/components/modals/link-recipe-dialog";
import { Button } from "@/components/ui/button";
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
  deleteMenuItem,
  saveMenuItem,
} from "@/lib/server-actions/menu-item-actions";
import { ButtonVariant } from "@/lib/types";
import type { MenuDish } from "@/lib/types/menu-types";
import {
  MENU_DISH_DESCRIPTION_MAX,
  MENU_DISH_TITLE_MAX,
  MENU_GUESTS_MAX,
} from "@/lib/utils/menus";

interface MenuDishDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  dish: MenuDish | null;
  guestCount: number | null;
}

interface PickedRecipe {
  id: string;
  title: string;
}

export function MenuDishDialog({
  open,
  onOpenChange,
  courseId,
  dish,
  guestCount,
}: MenuDishDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const servingsId = useId();
  const [recipe, setRecipe] = useState<PickedRecipe | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [title, setTitle] = useState("");
  const [recipeTitle, setRecipeTitle] = useState("");
  const [description, setDescription] = useState("");
  const [servings, setServings] = useState("");
  const [isSaving, startSaving] = useTransition();

  useEffect(() => {
    if (!open) return;
    setRecipe(dish?.recipeId ? { id: dish.recipeId, title: dish.title } : null);
    setChoosing(false);
    setTitle(dish?.title ?? "");
    setRecipeTitle(dish?.recipeId ? dish.title : "");
    setDescription(dish?.description ?? "");
    setServings(dish?.servings?.toString() ?? guestCount?.toString() ?? "");
  }, [open, dish, guestCount]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;
    const parsedServings = parseInt(servings, 10);
    startSaving(async () => {
      const result = await saveMenuItem({
        id: dish?.id ?? null,
        courseId,
        recipeId: recipe?.id ?? null,
        title,
        description: description || null,
        servings: Number.isNaN(parsedServings) ? null : parsedServings,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  const remove = () => {
    if (!dish) return;
    startSaving(async () => {
      const result = await deleteMenuItem(dish.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="min-w-0 space-y-5">
          <DialogHeader>
            <DialogTitle>{dish ? "Edit dish" : "Add a dish"}</DialogTitle>
            <DialogDescription>
              Link one of your recipes, or just name it: store-bought rolls
              count too.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <span className="block text-sm font-semibold">
              Recipe{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </span>
            {recipe ? (
              <div className="flex min-h-11 items-center gap-2 rounded-control bg-muted py-1 pr-1 pl-3">
                <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {recipe.title}
                </span>
                <Button
                  type="button"
                  variant={ButtonVariant.GHOST}
                  size="icon-sm"
                  aria-label="Unlink recipe"
                  onClick={() => setRecipe(null)}
                >
                  <X className="size-4" />
                </Button>
              </div>
            ) : choosing ? (
              <div className="space-y-2 rounded-tile bg-muted/50 p-3">
                <LinkRecipeSearch
                  initialQuery={title}
                  excludeRecipeId={null}
                  onSelect={(selected) => {
                    if (!title.trim() || title === recipeTitle)
                      setTitle(selected.title);
                    setRecipeTitle(selected.title);
                    setRecipe({ id: selected.id, title: selected.title });
                    setChoosing(false);
                  }}
                />
                <Button
                  type="button"
                  variant={ButtonVariant.GHOST}
                  size="sm"
                  onClick={() => setChoosing(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant={ButtonVariant.OUTLINE}
                onClick={() => setChoosing(true)}
              >
                <BookOpen className="size-4" />
                Pick a recipe
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={titleId}>Name on the menu</Label>
            <Input
              id={titleId}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Roast turkey"
              maxLength={MENU_DISH_TITLE_MAX}
              autoComplete="off"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={descriptionId}>Menu line</Label>
            <Input
              id={descriptionId}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="brown butter, sage, toasted hazelnut"
              maxLength={MENU_DISH_DESCRIPTION_MAX}
              autoComplete="off"
            />
            <p className="text-meta text-muted-foreground">
              Printed under the dish on the menu card.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor={servingsId}>Servings</Label>
            <Input
              id={servingsId}
              type="number"
              inputMode="numeric"
              min={1}
              max={MENU_GUESTS_MAX}
              value={servings}
              onChange={(event) => setServings(event.target.value)}
              className="w-32"
            />
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            {dish ? (
              <Button
                type="button"
                variant={ButtonVariant.GHOST}
                onClick={remove}
                disabled={isSaving}
                className="text-destructive"
              >
                Remove from menu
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
              <Button type="submit" disabled={isSaving || !title.trim()}>
                {isSaving ? "Saving…" : dish ? "Save" : "Add dish"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
