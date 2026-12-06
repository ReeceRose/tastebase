export * from "@/lib/types/import-types";
export * from "@/lib/types/recipe-types";
export * from "@/lib/types/storage-types";

import type { User } from "@/db/schema.base";
import type { Recipe } from "@/db/schema.recipes";
import type { RecipeShareSettings } from "@/lib/sharing/recipe-sharing-types";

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

// Sharing/visibility enums
export enum SharingType {
  PRIVATE = "private",
  LINK = "link",
  PUBLIC = "public",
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

// Rating variant enum
export enum RatingVariant {
  DEFAULT = "default",
  COMPACT = "compact",
  INLINE = "inline",
  DETAILED = "detailed",
}

// Form field types
export enum FormFieldType {
  TEXT = "text",
  NUMBER = "number",
  EMAIL = "email",
  URL = "url",
  TEXTAREA = "textarea",
}

// File/export format enums
export enum ExportFormat {
  JSON = "json",
  MARKDOWN = "markdown",
  PLAINTEXT = "plaintext",
  PDF = "pdf",
  RECIPE_CARD = "recipe-card",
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

// Permission levels
export enum PermissionLevel {
  VIEW = "view",
  COMMENT = "comment",
  EDIT = "edit",
  ADMIN = "admin",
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
  COOKED = "cooked",
  EDITED = "edited",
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

export enum JournalFilter {
  ALL = "all",
  COOKED = "cooked",
  NOTES = "notes",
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
// Common Omit patterns
export type ShareSettingsInput = Omit<
  RecipeShareSettings,
  "id" | "recipeId" | "userId" | "createdAt" | "updatedAt"
>;
