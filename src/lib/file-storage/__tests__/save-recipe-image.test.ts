import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  deleteRecipeImage,
  getRecipeImagePath,
  STORAGE_CONFIG,
  saveRecipeImage,
} from "@/lib/file-storage";

let directory = "";

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "tastebase-images-"));
  Object.assign(STORAGE_CONFIG, {
    uploadsDir: directory,
    recipeImagesDir: path.join(directory, "recipe-images"),
  });
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

async function phonePhoto(width: number, height: number, name: string) {
  const bytes = await sharp({
    create: { width, height, channels: 3, background: "#a33" },
  })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  return new File([new Uint8Array(bytes)], name, { type: "image/jpeg" });
}

describe("saving a photo", () => {
  it("turns a sideways phone photo upright", async () => {
    const saved = await saveRecipeImage(await phonePhoto(400, 300, "a.jpg"));
    if ("error" in saved) throw new Error(saved.error);
    expect([saved.width, saved.height]).toEqual([300, 400]);
    const stored = await sharp(getRecipeImagePath(saved.filename)).metadata();
    expect([stored.width, stored.height]).toEqual([300, 400]);
  });

  it("shrinks huge photos and names them by type", async () => {
    const saved = await saveRecipeImage(await phonePhoto(4000, 3000, "b.jfif"));
    if ("error" in saved) throw new Error(saved.error);
    expect(saved.height).toBe(2400);
    expect(saved.filename).toMatch(/\.jpg$/);
  });

  it("refuses to delete anything outside the photo folder", async () => {
    const database = path.join(directory, "tastebase.db");
    await writeFile(database, "recipes");
    expect(await deleteRecipeImage("../tastebase.db")).toBe(false);
    expect(existsSync(database)).toBe(true);
    expect(getRecipeImagePath("../../tastebase.db")).toBe(
      path.join(directory, "recipe-images", "tastebase.db"),
    );
  });
});
