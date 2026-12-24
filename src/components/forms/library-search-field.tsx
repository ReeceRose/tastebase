import { Search, X } from "lucide-react";
import { useId } from "react";

interface LibrarySearchFieldProps {
  text: string;
  onTextChange: (text: string) => void;
}

export function LibrarySearchField({
  text,
  onTextChange,
}: LibrarySearchFieldProps) {
  const searchId = useId();

  return (
    <div className="relative">
      <label htmlFor={searchId} className="sr-only">
        Search recipes
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
      />
      <input
        id={searchId}
        type="search"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        placeholder="Search by name, ingredient, note or source"
        className="h-12 w-full rounded-control border-2 border-foreground bg-card pr-12 pl-12 text-base sm:text-body outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/25 [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => onTextChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full outline-none hover:bg-foreground/5 focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
