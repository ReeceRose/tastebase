PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_recipe_videos` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`filename` text,
	`original_name` text,
	`mime_type` text,
	`file_size` integer,
	`embed_url` text,
	`thumbnail_url` text,
	`embed_checked_at` integer,
	`embed_gone_at` integer,
	`duration_seconds` integer,
	`title` text,
	`step_numbers` text DEFAULT '[]' NOT NULL,
	`sort_order` integer NOT NULL,
	`uploaded_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_recipe_videos`("id", "recipe_id", "filename", "original_name", "mime_type", "file_size", "duration_seconds", "title", "step_numbers", "sort_order", "uploaded_at") SELECT "id", "recipe_id", "filename", "original_name", "mime_type", "file_size", "duration_seconds", "title", "step_numbers", "sort_order", "uploaded_at" FROM `recipe_videos`;--> statement-breakpoint
DROP TABLE `recipe_videos`;--> statement-breakpoint
ALTER TABLE `__new_recipe_videos` RENAME TO `recipe_videos`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `recipe_videos_recipe_id_idx` ON `recipe_videos` (`recipe_id`);