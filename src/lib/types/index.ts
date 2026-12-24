export * from "@/lib/types/import-types";
export * from "@/lib/types/recipe-types";
export * from "@/lib/types/storage-types";

import type { User } from "@/db/schema.base";
import type { Recipe } from "@/db/schema.recipes";

// User preference enums
export enum TemperatureUnit {
  FAHRENHEIT = "fahrenheit",
  CELSIUS = "celsius",
}

export enum MeasurementUnit {
  IMPERIAL = "imperial",
  METRIC = "metric",
}

// Recipe difficulty enum
export enum RecipeDifficulty {
  EASY = "easy",
  MEDIUM = "medium",
  HARD = "hard",
}

// UI component variant enums
export enum ButtonVariant {
  DEFAULT = "default",
  OUTLINE = "outline",
  SECONDARY = "secondary",
  DESTRUCTIVE = "destructive",
  GHOST = "ghost",
  LINK = "link",
  ACCENT = "accent",
}

// View mode enums
export enum ViewMode {
  CARDS = "cards",
  GRID = "grid",
  LIST = "list",
}

// Sort order enum
export enum SortOrder {
  ASC = "asc",
  DESC = "desc",
}

// Message/feedback type enums
export enum MessageType {
  SUCCESS = "success",
  ERROR = "error",
  WARNING = "warning",
  INFO = "info",
}

// Size enums
export enum ComponentSize {
  SM = "sm",
  MD = "md",
  LG = "lg",
}

export enum RecipePdfStyle {
  PRINTER = "printer",
  DEVICE = "device",
}

export enum RecipePdfScreen {
  PHONE = "phone",
  TABLET = "tablet",
  LAPTOP = "laptop",
}

// Theme enum
export enum Theme {
  DARK = "dark",
  LIGHT = "light",
  SYSTEM = "system",
}

// Recipe and member colour swatches
export enum RecipeSwatch {
  TOMATO = "tomato",
  LEEK = "leek",
  AUBERGINE = "aubergine",
  BEET = "beet",
  TURMERIC = "turmeric",
  RADISH = "radish",
  SKY = "sky",
  HERB = "herb",
  CARROT = "carrot",
  KALE = "kale",
  BLUEBERRY = "blueberry",
  LAVENDER = "lavender",
  MUSHROOM = "mushroom",
  COCOA = "cocoa",
}

export interface SwatchClasses {
  bg: string;
  fg: string;
  deep: string;
}

// Chip variants
export enum ChipVariant {
  FILTER = "filter",
  FACT = "fact",
  TAG = "tag",
}

// Member avatar sizes
export enum AvatarSize {
  SM = "sm",
  MD = "md",
  LG = "lg",
}

// Recipe library scopes
export enum LibraryScope {
  ALL = "all",
  FAVOURITES = "favourites",
  RECENT = "recent",
  LIST = "list",
}

// Settings sections
export enum SettingsSection {
  PROFILE = "profile",
  HOUSEHOLD = "household",
  UNITS = "units",
  SHARING = "sharing",
  SAVING = "saving",
  TEMPLATES = "templates",
  SHORTCUTS = "shortcuts",
  STORAGE = "storage",
  SECURITY = "security",
}

export enum KeyboardShortcutAction {
  OPEN_SEARCH = "open-search",
  NEW_RECIPE = "new-recipe",
  GO_HOME = "go-home",
  GO_RECIPES = "go-recipes",
  EDIT_RECIPE = "edit-recipe",
  COOK_RECIPE = "cook-recipe",
  FAVOURITE_RECIPE = "favourite-recipe",
  EXPORT_RECIPE = "export-recipe",
}

export enum KeyboardShortcutScope {
  ANYWHERE = "anywhere",
  RECIPE = "recipe",
}

export type KeyboardShortcutBindings = Record<
  KeyboardShortcutAction,
  string | null
>;
export type KeyboardShortcutOverrides = Partial<KeyboardShortcutBindings>;

export interface KeyboardShortcutSettings {
  enabled: boolean;
  bindings: KeyboardShortcutOverrides;
}

export interface SegmentedOption {
  value: string;
  label: string;
}

export interface HouseholdMember {
  id: string;
  name: string;
}

// House activity kinds
export enum ActivityKind {
  ADDED = "added",
  NOTE = "note",
}

// Why Home suggests a recipe for dinner
export enum DinnerReason {
  QUICK = "quick",
  OLD_FAVOURITE = "old-favourite",
  NOT_LATELY = "not-lately",
  FAVOURITE = "favourite",
  NEW_FROM_HOUSE = "new-from-house",
  UNTRIED = "untried",
  COLLECTION = "collection",
}

// Navigation count keys
export enum NavCountKey {
  RECIPES = "recipes",
  FAVOURITES = "favourites",
}

// Recipe library sorting and visibility
export enum LibrarySort {
  NEWEST = "newest",
  RATING = "rating",
  QUICKEST = "quickest",
  TITLE = "title",
  UPDATED = "updated",
}

export enum LibraryVisibility {
  ALL = "all",
  MINE = "mine",
  PRIVATE = "private",
}

// Recipe editor
export enum EditorSection {
  BASICS = "basics",
  INGREDIENTS = "ingredients",
  METHOD = "method",
  PHOTOS = "photos",
  NUTRITION = "nutrition",
  DETAILS = "details",
  SHARING = "sharing",
}

// What a recipe photo shows. Untagged photos have no role.
export enum PhotoRole {
  INGREDIENTS = "ingredients",
  STEP = "step",
  FINISHED = "finished",
}

// What a video site said about an embedded video. UNKNOWN means it couldn't
// be asked, so nothing changes.
export enum VideoEmbedStatus {
  AVAILABLE = "available",
  GONE = "gone",
  UNKNOWN = "unknown",
}

export enum EditorMediaKind {
  PHOTO = "photo",
  VIDEO = "video",
  EMBED = "embed",
}

export enum JournalEntryKind {
  COOKED = "cooked",
  NOTE = "note",
}

export enum HouseFeedKind {
  ENTRY = "entry",
  NOTE = "note",
}

// The ids of the headings the recipe page's jump links go to
export enum RecipeSectionId {
  INGREDIENTS = "ingredients-title",
  METHOD = "method-title",
  HOUSE = "house-notes-title",
}

export enum JournalFilter {
  ALL = "all",
  COOKED = "cooked",
  NOTES = "notes",
  EVERYONE = "everyone",
}

export enum RecipeEditorMode {
  CREATE = "create",
  EDIT = "edit",
}

export enum ExtensionPresence {
  UNKNOWN = "unknown",
  INSTALLED = "installed",
  MISSING = "missing",
  UNSUPPORTED = "unsupported",
}

export enum AddRecipeStep {
  START = "start",
  IMPORTING = "importing",
  REVIEW = "review",
}

// Recipe change history
export enum RecipeChangeType {
  TITLE = "title",
  INGREDIENTS = "ingredients",
  INSTRUCTIONS = "instructions",
  METADATA = "metadata",
  IMAGES = "images",
  MAJOR = "major",
}

// Recipe comparison
export enum CompareMeasure {
  WEIGHT = "weight",
  VOLUME = "volume",
  COUNT = "count",
}

// Menus. Course kinds are fixed for now; menu_courses.label leaves room for
// custom courses later.
export enum MenuCourseKind {
  APPETIZER = "appetizer",
  SOUP_SALAD = "soup_salad",
  MAIN = "main",
  SIDE = "side",
  DESSERT = "dessert",
  DRINK = "drink",
  OTHER = "other",
}

export enum MenuPrintTheme {
  FINE_DINING = "fine_dining",
  MARKET = "market",
}

export enum WakeLockStatus {
  PENDING = "pending",
  ON = "on",
  UNAVAILABLE = "unavailable",
}

export enum LeaveCookingReason {
  EXIT = "exit",
  FINISH = "finish",
}

// The sizes the recipe image route serves
export enum RecipeImageSize {
  THUMBNAIL = "thumbnail",
  SMALL = "small",
  MEDIUM = "medium",
  LARGE = "large",
  ORIGINAL = "original",
}

export enum MenuPdfKind {
  MENU = "menu",
  PREP = "prep",
  SHOPPING = "shopping",
}

export enum PdfFontStyle {
  NORMAL = "normal",
  ITALIC = "italic",
}

export enum PaperSize {
  LETTER = "letter",
  A4 = "a4",
}

export enum ShoppingPdfStyle {
  STANDARD = "standard",
  SIMPLE = "simple",
}

export enum ShoppingPdfSize {
  SMALL = "small",
  MEDIUM = "medium",
  LARGE = "large",
}

// Common type aliases for Pick/Omit patterns
export type UserPreferencesSubset = Pick<
  User,
  "preferredTemperatureUnit" | "preferredWeightUnit" | "preferredVolumeUnit"
>;
export type RecipeDisplayInfo = Pick<
  Recipe,
  "title" | "description" | "cuisine"
>;
