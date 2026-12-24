-- Repeated taps could save the same favourite or list item twice, so the
-- copies go before the unique indexes are made.
DELETE FROM `recipe_favorites` WHERE `rowid` NOT IN (SELECT MIN(`rowid`) FROM `recipe_favorites` GROUP BY `recipe_id`, `user_id`);--> statement-breakpoint
DELETE FROM `recipe_collection_items` WHERE `rowid` NOT IN (SELECT MIN(`rowid`) FROM `recipe_collection_items` GROUP BY `collection_id`, `recipe_id`);--> statement-breakpoint
DROP INDEX `recipe_favorites_unique_idx`;--> statement-breakpoint
CREATE UNIQUE INDEX `recipe_favorites_unique_idx` ON `recipe_favorites` (`recipe_id`,`user_id`);--> statement-breakpoint
ALTER TABLE `recipe_cooks` ADD `journal_entry_id` text REFERENCES journal_entries(id) ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `recipe_cooks_journal_entry_id_idx` ON `recipe_cooks` (`journal_entry_id`);--> statement-breakpoint
CREATE INDEX `journal_photos_filename_idx` ON `journal_photos` (`filename`);--> statement-breakpoint
CREATE UNIQUE INDEX `recipe_collection_items_unique_idx` ON `recipe_collection_items` (`collection_id`,`recipe_id`);--> statement-breakpoint
CREATE INDEX `recipe_images_filename_idx` ON `recipe_images` (`filename`);--> statement-breakpoint
CREATE INDEX `recipe_videos_filename_idx` ON `recipe_videos` (`filename`);