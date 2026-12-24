import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ButtonVariant, LibrarySort, ViewMode } from "@/lib/types";
import type {
  LibraryFilters,
  LibraryFilterUpdate,
} from "@/lib/types/recipe-types";

interface LibraryViewControlsProps {
  filters: LibraryFilters;
  onChange: (change: LibraryFilterUpdate) => void;
}

const SORT_OPTIONS = [
  { value: LibrarySort.NEWEST, label: "Newest first" },
  { value: LibrarySort.RATING, label: "Top rated" },
  { value: LibrarySort.QUICKEST, label: "Quickest first" },
  { value: LibrarySort.TITLE, label: "A to Z" },
  { value: LibrarySort.UPDATED, label: "Recently changed" },
];

const VIEW_OPTIONS = [
  { value: ViewMode.CARDS, label: "Tiles" },
  { value: ViewMode.LIST, label: "List" },
];

export function LibraryViewControls({
  filters,
  onChange,
}: LibraryViewControlsProps) {
  const isList = filters.view === ViewMode.LIST;
  const showAs = (view: ViewMode) => onChange({ view, page: filters.page });

  return (
    <div className="ml-auto flex items-center gap-1 md:gap-2">
      <Select
        value={filters.sort ?? LibrarySort.NEWEST}
        onValueChange={(value) => onChange({ sort: value as LibrarySort })}
      >
        <SelectTrigger
          aria-label="Sort recipes"
          className="border-transparent bg-transparent px-2 font-semibold data-[size=default]:h-11 md:min-w-44 md:border-input md:bg-card md:px-4 md:font-normal"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        size="icon"
        variant={ButtonVariant.GHOST}
        aria-label={isList ? "Show as tiles" : "Show as a list"}
        onClick={() => showAs(isList ? ViewMode.CARDS : ViewMode.LIST)}
        className="size-11 md:hidden"
      >
        {isList ? <LayoutGrid /> : <List />}
      </Button>
      <SegmentedControl
        label="Show recipes as"
        options={VIEW_OPTIONS}
        value={filters.view}
        onValueChange={(value) => showAs(value as ViewMode)}
        className="hidden md:inline-flex"
      />
    </div>
  );
}
