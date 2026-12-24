import { LibraryScope, LibraryVisibility, RecipeDifficulty } from "@/lib/types";
import {
  type ActiveLibraryFilter,
  LibraryFilterKind,
  type LibraryFilterOption,
  type LibraryFilterSelect,
} from "@/lib/types/library-types";
import type {
  LibraryFacets,
  LibraryFilters,
  LibraryFilterUpdate,
} from "@/lib/types/recipe-types";
import { formatTotalTime } from "@/lib/utils/time-formatting";

const ANY = "any";

export const TIME_OPTIONS = [
  { value: 30, label: "Under 30 min" },
  { value: 60, label: "Under an hour" },
];

const DIFFICULTY_OPTIONS: LibraryFilterOption[] = [
  { value: RecipeDifficulty.EASY, label: "Easy" },
  { value: RecipeDifficulty.MEDIUM, label: "Medium" },
  { value: RecipeDifficulty.HARD, label: "Takes effort" },
];

const VISIBILITY_OPTIONS: LibraryFilterOption[] = [
  { value: LibraryVisibility.ALL, label: "Everyone's recipes" },
  { value: LibraryVisibility.MINE, label: "Just mine" },
  { value: LibraryVisibility.PRIVATE, label: "Only visible to me" },
];

const FILTER_NAMES: Record<LibraryFilterKind, string> = {
  [LibraryFilterKind.AUTHOR]: "cook",
  [LibraryFilterKind.TIME]: "time",
  [LibraryFilterKind.LIST]: "list",
  [LibraryFilterKind.DIFFICULTY]: "difficulty",
  [LibraryFilterKind.CUISINE]: "cuisine",
  [LibraryFilterKind.SOURCE]: "source",
  [LibraryFilterKind.TAG]: "tag",
  [LibraryFilterKind.WHOSE]: "whose recipes",
};

// Time and cooks stay out as chips on phones. These go in the sheet.
export const SHEET_KINDS = new Set([
  LibraryFilterKind.LIST,
  LibraryFilterKind.DIFFICULTY,
  LibraryFilterKind.CUISINE,
  LibraryFilterKind.SOURCE,
  LibraryFilterKind.TAG,
  LibraryFilterKind.WHOSE,
]);

// Clears everything but the search words, which have their own clear button.
export const NO_FILTERS: LibraryFilterUpdate = {
  authorId: null,
  difficulty: null,
  cuisine: null,
  source: null,
  tags: [],
  listId: null,
  maxTime: null,
  visibility: LibraryVisibility.ALL,
};

function namedOptions(names: string[]): LibraryFilterOption[] {
  return names.map((name) => ({ value: name, label: name }));
}

// An old link can name something that's gone, and it should still show as set.
function withCurrent(
  options: LibraryFilterOption[],
  current: string | null,
  label: string | null,
): LibraryFilterOption[] {
  if (!current || options.some((option) => option.value === current)) {
    return options;
  }
  return [...options, { value: current, label: label ?? current }];
}

export function memberLabel(
  member: { id: string; name: string },
  currentUserId: string,
): string {
  return member.id === currentUserId ? "You" : member.name.split(" ")[0];
}

export function libraryFilterSelects(
  filters: LibraryFilters,
  facets: LibraryFacets,
): LibraryFilterSelect[] {
  const optional = (
    kind: LibraryFilterKind,
    label: string,
    current: string | null,
    options: LibraryFilterOption[],
    updateFor: (value: string | null) => LibraryFilterUpdate,
  ): LibraryFilterSelect => ({
    kind,
    label,
    value: current ?? ANY,
    isSet: current !== null,
    options: [{ value: ANY, label: `Any ${label.toLowerCase()}` }, ...options],
    updateFor: (value) => updateFor(value === ANY ? null : value),
  });

  const lists =
    filters.scope === LibraryScope.LIST
      ? []
      : withCurrent(
          facets.lists.map((list) => ({ value: list.id, label: list.name })),
          filters.listId,
          "Another list",
        );
  const cuisines = withCurrent(
    namedOptions(facets.cuisines),
    filters.cuisine,
    null,
  );
  const sources = withCurrent(
    namedOptions(facets.sources),
    filters.source,
    null,
  );
  const tag = filters.tags[0] ?? null;
  const tags = withCurrent(namedOptions(facets.tags), tag, null);

  return [
    ...(lists.length > 0
      ? [
          optional(
            LibraryFilterKind.LIST,
            "List",
            filters.listId,
            lists,
            (listId) => ({ listId }),
          ),
        ]
      : []),
    optional(
      LibraryFilterKind.DIFFICULTY,
      "Difficulty",
      filters.difficulty,
      DIFFICULTY_OPTIONS,
      (value) => ({ difficulty: value as RecipeDifficulty | null }),
    ),
    ...(cuisines.length > 0
      ? [
          optional(
            LibraryFilterKind.CUISINE,
            "Cuisine",
            filters.cuisine,
            cuisines,
            (cuisine) => ({ cuisine }),
          ),
        ]
      : []),
    ...(sources.length > 0
      ? [
          optional(
            LibraryFilterKind.SOURCE,
            "Source",
            filters.source,
            sources,
            (source) => ({ source }),
          ),
        ]
      : []),
    ...(tags.length > 0
      ? [
          optional(LibraryFilterKind.TAG, "Tag", tag, tags, (value) => ({
            tags: value ? [value] : [],
          })),
        ]
      : []),
    {
      kind: LibraryFilterKind.WHOSE,
      label: "Whose recipes",
      value: filters.visibility,
      isSet: filters.visibility !== LibraryVisibility.ALL,
      options: VISIBILITY_OPTIONS,
      updateFor: (value) => ({
        visibility: value as LibraryVisibility,
        authorId: null,
      }),
    },
  ];
}

function activeFilter(
  kind: LibraryFilterKind,
  label: string,
  removal: LibraryFilterUpdate,
): ActiveLibraryFilter {
  return {
    key: `${kind}:${label}`,
    kind,
    label,
    removeLabel: `Remove ${FILTER_NAMES[kind]} filter: ${label}`,
    removal,
  };
}

export function activeLibraryFilters(
  filters: LibraryFilters,
  facets: LibraryFacets,
  currentUserId: string,
): ActiveLibraryFilter[] {
  const active: ActiveLibraryFilter[] = [];

  if (filters.maxTime) {
    const known = TIME_OPTIONS.find((time) => time.value === filters.maxTime);
    const label = known?.label ?? `Under ${formatTotalTime(filters.maxTime)}`;
    active.push(activeFilter(LibraryFilterKind.TIME, label, { maxTime: null }));
  }

  // "Just mine" wins over a chosen cook, so only it is shown as set.
  if (filters.authorId && filters.visibility === LibraryVisibility.ALL) {
    const member = facets.members.find(({ id }) => id === filters.authorId);
    active.push(
      activeFilter(
        LibraryFilterKind.AUTHOR,
        member ? memberLabel(member, currentUserId) : "Someone else",
        { authorId: null },
      ),
    );
  }

  for (const select of libraryFilterSelects(filters, facets)) {
    if (select.kind === LibraryFilterKind.TAG) {
      for (const tag of filters.tags) {
        active.push(
          activeFilter(LibraryFilterKind.TAG, tag, {
            tags: filters.tags.filter((other) => other !== tag),
          }),
        );
      }
    } else if (select.isSet) {
      const chosen = select.options.find(({ value }) => value === select.value);
      active.push(
        activeFilter(
          select.kind,
          chosen?.label ?? select.value,
          select.kind === LibraryFilterKind.WHOSE
            ? select.updateFor(LibraryVisibility.ALL)
            : select.updateFor(ANY),
        ),
      );
    }
  }

  return active;
}
