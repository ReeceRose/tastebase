import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LibraryFilterSelect as FilterSelect } from "@/lib/types/library-types";
import type { LibraryFilterUpdate } from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";

interface FilterOptionsProps {
  filter: FilterSelect;
}

interface LibraryFilterSelectProps extends FilterOptionsProps {
  onChange: (change: LibraryFilterUpdate) => void;
  id?: string;
}

const setClass =
  "border-primary bg-primary text-primary-foreground [&_svg:not([class*='text-'])]:text-primary-foreground";

function FilterOptions({ filter }: FilterOptionsProps) {
  return (
    <SelectContent>
      {filter.options.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  );
}

export function LibraryFilterPill({
  filter,
  onChange,
}: LibraryFilterSelectProps) {
  return (
    <Select
      value={filter.value}
      onValueChange={(value) => onChange(filter.updateFor(value))}
    >
      <SelectTrigger
        size="sm"
        aria-label={filter.label}
        className={cn(
          "max-w-60 rounded-full border-foreground px-3.5 text-sm font-semibold",
          filter.isSet && setClass,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <FilterOptions filter={filter} />
    </Select>
  );
}

export function LibraryFilterField({
  filter,
  onChange,
  id,
}: LibraryFilterSelectProps) {
  return (
    <Select
      value={filter.value}
      onValueChange={(value) => onChange(filter.updateFor(value))}
    >
      <SelectTrigger
        id={id}
        className={cn(
          "w-full",
          filter.isSet && "border-foreground font-semibold",
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <FilterOptions filter={filter} />
    </Select>
  );
}
