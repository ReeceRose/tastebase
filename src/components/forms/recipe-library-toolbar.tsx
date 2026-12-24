"use client";

import { useRef } from "react";
import { LibraryFilterPill } from "@/components/forms/library-filter-select";
import { LibrarySearchField } from "@/components/forms/library-search-field";
import { LibraryViewControls } from "@/components/forms/library-view-controls";
import { ActiveFilterChips } from "@/components/lists/active-filter-chips";
import { LibraryTotal } from "@/components/lists/library-total";
import { LibraryFilterSheet } from "@/components/modals/library-filter-sheet";
import { Chip } from "@/components/ui/chip";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { useLibraryFilters } from "@/hooks/use-library-filters";
import { AvatarSize, LibraryVisibility } from "@/lib/types";
import type { LibraryFacets, LibraryFilters } from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import {
  activeLibraryFilters,
  libraryFilterSelects,
  memberLabel,
  NO_FILTERS,
  SHEET_KINDS,
  TIME_OPTIONS,
} from "@/lib/utils/library-filters";
import {
  hasActiveFilters,
  libraryParamsToQuery,
} from "@/lib/utils/library-params";

interface RecipeLibraryToolbarProps {
  filters: LibraryFilters;
  facets: LibraryFacets;
  basePath: string;
  currentUserId: string;
  total: Promise<number | null>;
}

const toggleClass = "min-h-11 md:min-h-9";

function recipeCount(total: number): string {
  return `${total} ${total === 1 ? "recipe" : "recipes"}`;
}

export function RecipeLibraryToolbar({
  filters: saved,
  facets,
  basePath,
  currentUserId,
  total,
}: RecipeLibraryToolbarProps) {
  const { filters, text, setText, update, isPending } = useLibraryFilters(
    saved,
    basePath,
  );
  const countRef = useRef<HTMLParagraphElement>(null);
  const filtered = hasActiveFilters(saved);
  const selects = libraryFilterSelects(filters, facets);
  const active = activeLibraryFilters(filters, facets, currentUserId);
  const inSheet = active.filter((filter) => SHEET_KINDS.has(filter.kind));
  const members = facets.members.length > 1 ? facets.members : [];
  const totalProps = {
    total,
    isPending,
    searchKey: libraryParamsToQuery({ ...saved, page: 1 }),
  };

  return (
    <div className="space-y-3" aria-busy={isPending}>
      <LibrarySearchField text={text} onTextChange={setText} />

      <div className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&>*]:shrink-0">
        <LibraryFilterSheet
          selects={selects}
          count={inSheet.length}
          onChange={update}
          onClear={() =>
            update({
              ...NO_FILTERS,
              maxTime: filters.maxTime,
              authorId: filters.authorId,
            })
          }
          showLabel={
            <LibraryTotal
              {...totalProps}
              waiting="Show recipes"
              format={(count) =>
                count === null ? "Show recipes" : `Show ${recipeCount(count)}`
              }
            />
          }
        />

        {TIME_OPTIONS.map((option) => {
          const pressed = filters.maxTime === option.value;
          return (
            <Chip
              key={option.value}
              aria-pressed={pressed}
              onClick={() => update({ maxTime: pressed ? null : option.value })}
              className={toggleClass}
            >
              {option.label}
            </Chip>
          );
        })}

        {members.map((member) => {
          const pressed =
            filters.authorId === member.id &&
            filters.visibility === LibraryVisibility.ALL;
          return (
            <Chip
              key={member.id}
              aria-pressed={pressed}
              onClick={() =>
                update({
                  authorId: pressed ? null : member.id,
                  visibility: LibraryVisibility.ALL,
                })
              }
              className={cn(toggleClass, "pl-1.5")}
            >
              <MemberAvatar
                userId={member.id}
                name={member.name}
                size={AvatarSize.SM}
                decorative
              />
              {memberLabel(member, currentUserId)}
            </Chip>
          );
        })}

        <div className="hidden md:contents">
          {selects.map((filter) => (
            <LibraryFilterPill
              key={filter.kind}
              filter={filter}
              onChange={update}
            />
          ))}
        </div>
      </div>

      <ActiveFilterChips
        active={active}
        onRemove={update}
        onClear={() => update(NO_FILTERS)}
        onEmptied={() => countRef.current?.focus({ preventScroll: true })}
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p
          ref={countRef}
          tabIndex={-1}
          aria-live="polite"
          className="rounded-sm text-meta outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <LibraryTotal
            {...totalProps}
            waiting="Updating…"
            format={(count) => {
              if (count === null) return "";
              return filtered
                ? `${recipeCount(count)} match`
                : recipeCount(count);
            }}
          />
        </p>
        <LibraryViewControls filters={filters} onChange={update} />
      </div>
    </div>
  );
}
