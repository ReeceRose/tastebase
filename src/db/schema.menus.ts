import { relations, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "@/db/schema.base";
import { recipes } from "@/db/schema.recipes";
import { MenuCourseKind, MenuPrintTheme } from "@/lib/types";
import type { ShoppingListEdits } from "@/lib/types/shopping-list-types";

// A dated occasion (Christmas dinner, Thanksgiving) with dishes by course
export const menus = sqliteTable(
  "menus",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    // A calendar day (YYYY-MM-DD), not a moment, so time zones can't move it
    eventDate: text("event_date").notNull(),
    guestCount: integer("guest_count"),
    notes: text("notes"),
    swatch: text("swatch"),
    isPublic: integer("is_public", { mode: "boolean" })
      .default(false)
      .notNull(),
    printTheme: text("print_theme", {
      enum: [MenuPrintTheme.FINE_DINING, MenuPrintTheme.MARKET],
    })
      .default(MenuPrintTheme.FINE_DINING)
      .notNull(),
    printSubtitle: text("print_subtitle"),
    // Rows the owner combined or took off the shopping list
    shoppingEdits: text("shopping_edits", {
      mode: "json",
    }).$type<ShoppingListEdits>(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull(),
  },
  (table) => [
    index("menus_user_id_idx").on(table.userId),
    index("menus_event_date_idx").on(table.eventDate),
  ],
);

// A course on a menu. label is unused until custom courses exist.
export const menuCourses = sqliteTable(
  "menu_courses",
  {
    id: text("id").primaryKey(),
    menuId: text("menu_id")
      .notNull()
      .references(() => menus.id, { onDelete: "cascade" }),
    kind: text("kind", {
      enum: [
        MenuCourseKind.APPETIZER,
        MenuCourseKind.SOUP_SALAD,
        MenuCourseKind.MAIN,
        MenuCourseKind.SIDE,
        MenuCourseKind.DESSERT,
        MenuCourseKind.DRINK,
        MenuCourseKind.OTHER,
      ],
    }).notNull(),
    label: text("label"),
    // Wall-clock HH:MM on the event day
    serveTime: text("serve_time"),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("menu_courses_menu_id_idx").on(table.menuId)],
);

// A dish: a recipe, or just a name ("store-bought rolls")
export const menuItems = sqliteTable(
  "menu_items",
  {
    id: text("id").primaryKey(),
    menuId: text("menu_id")
      .notNull()
      .references(() => menus.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => menuCourses.id, { onDelete: "cascade" }),
    recipeId: text("recipe_id").references(() => recipes.id, {
      onDelete: "set null",
    }),
    // Kept so the dish still has a name after its recipe is deleted
    title: text("title").notNull(),
    // The short line printed under the dish on the menu card
    description: text("description"),
    servings: integer("servings"),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [
    index("menu_items_menu_id_idx").on(table.menuId),
    index("menu_items_course_id_idx").on(table.courseId),
    index("menu_items_recipe_id_idx").on(table.recipeId),
  ],
);

// A hand-written prep task, optionally covering some steps of one dish
export const menuTasks = sqliteTable(
  "menu_tasks",
  {
    id: text("id").primaryKey(),
    menuId: text("menu_id")
      .notNull()
      .references(() => menus.id, { onDelete: "cascade" }),
    itemId: text("item_id").references(() => menuItems.id, {
      onDelete: "set null",
    }),
    label: text("label").notNull(),
    // Days relative to the event: 0 is the day, -1 the day before
    dayOffset: integer("day_offset").default(0).notNull(),
    time: text("time"),
    durationMinutes: integer("duration_minutes"),
    // Step numbers, because saving a recipe gives its steps new ids
    stepNumbers: text("step_numbers", { mode: "json" }).$type<number[]>(),
    // The linked steps' text when they were picked, to spot recipe edits
    stepSnapshot: text("step_snapshot", { mode: "json" }).$type<string[]>(),
    done: integer("done", { mode: "boolean" }).default(false).notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [
    index("menu_tasks_menu_id_idx").on(table.menuId),
    index("menu_tasks_item_id_idx").on(table.itemId),
  ],
);

export const menusRelations = relations(menus, ({ one, many }) => ({
  user: one(users, { fields: [menus.userId], references: [users.id] }),
  courses: many(menuCourses),
  items: many(menuItems),
  tasks: many(menuTasks),
}));

export const menuCoursesRelations = relations(menuCourses, ({ one, many }) => ({
  menu: one(menus, { fields: [menuCourses.menuId], references: [menus.id] }),
  items: many(menuItems),
}));

export const menuItemsRelations = relations(menuItems, ({ one }) => ({
  menu: one(menus, { fields: [menuItems.menuId], references: [menus.id] }),
  course: one(menuCourses, {
    fields: [menuItems.courseId],
    references: [menuCourses.id],
  }),
  recipe: one(recipes, {
    fields: [menuItems.recipeId],
    references: [recipes.id],
  }),
}));

export const menuTasksRelations = relations(menuTasks, ({ one }) => ({
  menu: one(menus, { fields: [menuTasks.menuId], references: [menus.id] }),
  item: one(menuItems, {
    fields: [menuTasks.itemId],
    references: [menuItems.id],
  }),
}));

export type MenuRow = typeof menus.$inferSelect;
export type MenuCourseRow = typeof menuCourses.$inferSelect;
export type MenuItemRow = typeof menuItems.$inferSelect;
export type MenuTaskRow = typeof menuTasks.$inferSelect;
