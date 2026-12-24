import type { LibraryFilterUpdate } from "@/lib/types/recipe-types";

export enum LibraryFilterKind {
  AUTHOR = "author",
  TIME = "time",
  LIST = "list",
  DIFFICULTY = "difficulty",
  CUISINE = "cuisine",
  SOURCE = "source",
  TAG = "tag",
  WHOSE = "whose",
}

export interface LibraryFilterOption {
  value: string;
  label: string;
}

export interface LibraryFilterSelect {
  kind: LibraryFilterKind;
  label: string;
  value: string;
  isSet: boolean;
  options: LibraryFilterOption[];
  updateFor: (value: string) => LibraryFilterUpdate;
}

export interface ActiveLibraryFilter {
  key: string;
  kind: LibraryFilterKind;
  label: string;
  removeLabel: string;
  removal: LibraryFilterUpdate;
}
