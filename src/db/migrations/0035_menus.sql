CREATE TABLE `menu_courses` (
	`id` text PRIMARY KEY NOT NULL,
	`menu_id` text NOT NULL,
	`kind` text NOT NULL,
	`label` text,
	`serve_time` text,
	`sort_order` integer NOT NULL,
	FOREIGN KEY (`menu_id`) REFERENCES `menus`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `menu_courses_menu_id_idx` ON `menu_courses` (`menu_id`);--> statement-breakpoint
CREATE TABLE `menu_items` (
	`id` text PRIMARY KEY NOT NULL,
	`menu_id` text NOT NULL,
	`course_id` text NOT NULL,
	`recipe_id` text,
	`title` text NOT NULL,
	`description` text,
	`servings` integer,
	`sort_order` integer NOT NULL,
	FOREIGN KEY (`menu_id`) REFERENCES `menus`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`course_id`) REFERENCES `menu_courses`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `menu_items_menu_id_idx` ON `menu_items` (`menu_id`);--> statement-breakpoint
CREATE INDEX `menu_items_course_id_idx` ON `menu_items` (`course_id`);--> statement-breakpoint
CREATE INDEX `menu_items_recipe_id_idx` ON `menu_items` (`recipe_id`);--> statement-breakpoint
CREATE TABLE `menu_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`menu_id` text NOT NULL,
	`item_id` text,
	`label` text NOT NULL,
	`day_offset` integer DEFAULT 0 NOT NULL,
	`time` text,
	`duration_minutes` integer,
	`step_numbers` text,
	`step_snapshot` text,
	`done` integer DEFAULT false NOT NULL,
	`sort_order` integer NOT NULL,
	FOREIGN KEY (`menu_id`) REFERENCES `menus`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `menu_items`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `menu_tasks_menu_id_idx` ON `menu_tasks` (`menu_id`);--> statement-breakpoint
CREATE INDEX `menu_tasks_item_id_idx` ON `menu_tasks` (`item_id`);--> statement-breakpoint
CREATE TABLE `menus` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`event_date` text NOT NULL,
	`guest_count` integer,
	`notes` text,
	`swatch` text,
	`is_public` integer DEFAULT false NOT NULL,
	`print_theme` text DEFAULT 'fine_dining' NOT NULL,
	`print_subtitle` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `menus_slug_unique` ON `menus` (`slug`);--> statement-breakpoint
CREATE INDEX `menus_user_id_idx` ON `menus` (`user_id`);--> statement-breakpoint
CREATE INDEX `menus_event_date_idx` ON `menus` (`event_date`);