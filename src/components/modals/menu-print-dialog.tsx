"use client";

import { FileDown } from "lucide-react";
import { useId, useState } from "react";
import { RecipeExportPreview } from "@/components/modals/recipe-export-preview";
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
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { useDebouncedValue } from "@/hooks/use-debounced-search";
import { saveMenuPrintSettings } from "@/lib/server-actions/menu-actions";
import {
  ButtonVariant,
  MenuPdfKind,
  MenuPrintTheme,
  PaperSize,
  ShoppingPdfSize,
  ShoppingPdfStyle,
} from "@/lib/types";
import type { MenuDetail } from "@/lib/types/menu-types";
import { menuPdfFilename, menuPdfUrl } from "@/lib/utils/menu-pdf-url";
import { MENU_SUBTITLE_MAX, MENU_THEME_LABELS } from "@/lib/utils/menus";

interface MenuPrintDialogProps {
  menu: MenuDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const THEME_OPTIONS = Object.values(MenuPrintTheme).map((theme) => ({
  value: theme,
  label: MENU_THEME_LABELS[theme],
}));

const PAPER_OPTIONS = [
  { value: PaperSize.LETTER, label: "Letter" },
  { value: PaperSize.A4, label: "A4" },
];

const THEME_HINTS: Record<MenuPrintTheme, string> = {
  [MenuPrintTheme.FINE_DINING]:
    "Centred serif type in a thin frame. Made for the table.",
  [MenuPrintTheme.MARKET]:
    "Bold type with the menu's colour, like the rest of Tastebase.",
};

const SUBTITLE_DELAY_MS = 400;

export function MenuPrintDialog({
  menu,
  open,
  onOpenChange,
}: MenuPrintDialogProps) {
  const subtitleId = useId();
  const descriptionsId = useId();
  const timesId = useId();
  const perCourseId = useId();
  const [theme, setTheme] = useState(menu.printTheme);
  const [subtitle, setSubtitle] = useState(menu.printSubtitle ?? "");
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [showTimes, setShowTimes] = useState(false);
  const [pagePerCourse, setPagePerCourse] = useState(false);
  const [paper, setPaper] = useState<PaperSize>(PaperSize.LETTER);
  const [attempt, setAttempt] = useState(0);
  const previewSubtitle = useDebouncedValue(subtitle, SUBTITLE_DELAY_MS);
  const choices = {
    kind: MenuPdfKind.MENU,
    theme,
    subtitle,
    showDescriptions,
    showTimes,
    pagePerCourse,
    paper,
    listStyle: ShoppingPdfStyle.STANDARD,
    listSize: ShoppingPdfSize.SMALL,
    twoColumns: true,
    showDishes: true,
  };

  const remember = () => {
    if (!menu.isOwner) return;
    const printSubtitle = subtitle.trim() || null;
    if (theme === menu.printTheme && printSubtitle === menu.printSubtitle)
      return;
    saveMenuPrintSettings(menu.id, { printTheme: theme, printSubtitle }).catch(
      () => null,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Print the menu</DialogTitle>
          <DialogDescription>{menu.title}</DialogDescription>
        </DialogHeader>

        <div className="grid min-w-0 gap-5 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
          <div className="space-y-4">
            <SegmentedControl
              label="Theme"
              options={THEME_OPTIONS}
              value={theme}
              onValueChange={(value) =>
                setTheme(
                  value === MenuPrintTheme.MARKET
                    ? MenuPrintTheme.MARKET
                    : MenuPrintTheme.FINE_DINING,
                )
              }
            />
            <p className="text-meta text-muted-foreground">
              {THEME_HINTS[theme]}
            </p>
            <div className="space-y-2">
              <Label htmlFor={subtitleId}>Line above the title</Label>
              <Input
                id={subtitleId}
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                placeholder="Christmas Eve · 2026"
                maxLength={MENU_SUBTITLE_MAX}
                autoComplete="off"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={descriptionsId}>Menu lines under dishes</Label>
              <Switch
                id={descriptionsId}
                checked={showDescriptions}
                onCheckedChange={setShowDescriptions}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={timesId}>Course times</Label>
              <Switch
                id={timesId}
                checked={showTimes}
                onCheckedChange={setShowTimes}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={perCourseId}>A page for each course</Label>
              <Switch
                id={perCourseId}
                checked={pagePerCourse}
                onCheckedChange={setPagePerCourse}
              />
            </div>
            <SegmentedControl
              label="Paper size"
              options={PAPER_OPTIONS}
              value={paper}
              onValueChange={(value) =>
                setPaper(
                  value === PaperSize.A4 ? PaperSize.A4 : PaperSize.LETTER,
                )
              }
            />
          </div>

          <div className="max-h-[45dvh] overflow-y-auto rounded-control bg-muted p-3 md:max-h-[62dvh]">
            <RecipeExportPreview
              key={attempt}
              url={menuPdfUrl(
                menu.slug,
                { ...choices, subtitle: previewSubtitle },
                false,
              )}
              onRetry={() => setAttempt((value) => value + 1)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant={ButtonVariant.ACCENT} asChild>
            <a
              href={menuPdfUrl(menu.slug, choices, true)}
              download={menuPdfFilename(menu.slug, MenuPdfKind.MENU)}
              onClick={remember}
            >
              <FileDown className="size-4" />
              Download PDF
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
