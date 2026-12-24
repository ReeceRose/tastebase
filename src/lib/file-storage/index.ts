import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { isStoredImageName } from "@/lib/utils/stored-image-name";

const logger = createOperationLogger("file-storage");

// File storage configuration
export const STORAGE_CONFIG = {
  uploadsDir: path.join(process.cwd(), "uploads"),
  recipeImagesDir: path.join(process.cwd(), "uploads", "recipe-images"),
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxImageEdge: 2400,
  allowedMimeTypes: [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
  ] as const,
  imageSizes: {
    thumbnail: { width: 150, height: 150 },
    small: { width: 400, height: 300 },
    medium: { width: 800, height: 600 },
    large: { width: 1200, height: 900 },
  },
} as const;

export type ImageSize = keyof typeof STORAGE_CONFIG.imageSizes;

export interface FileUploadResult {
  filename: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  width?: number;
  height?: number;
  variants?: Record<ImageSize, string>;
}

enum FileValidationErrorCode {
  FILE_TOO_LARGE = "FILE_TOO_LARGE",
  INVALID_TYPE = "INVALID_TYPE",
  INVALID_FILE = "INVALID_FILE",
  STORAGE_ERROR = "STORAGE_ERROR",
}

export interface SaveRecipeImageOptions {
  // The bytes are already a web-ready file in the extension's format, so the
  // original is written as-is instead of being encoded again.
  alreadyEncoded: boolean;
}

export interface FileValidationError {
  error: string;
  code: FileValidationErrorCode;
}

// Initialize storage directories
function initializeStorage() {
  try {
    if (!existsSync(STORAGE_CONFIG.uploadsDir)) {
      mkdirSync(STORAGE_CONFIG.uploadsDir, { recursive: true });
      logger.info("Created uploads directory");
    }

    if (!existsSync(STORAGE_CONFIG.recipeImagesDir)) {
      mkdirSync(STORAGE_CONFIG.recipeImagesDir, { recursive: true });
      logger.info("Created recipe images directory");
    }
  } catch (error) {
    logError(logger, "Failed to initialize storage directories", error);
    throw error;
  }
}

// Validate file before processing
function validateFile(file: File): FileValidationError | null {
  // Check file size
  if (file.size > STORAGE_CONFIG.maxFileSize) {
    return {
      error: `File size too large. Maximum size is ${STORAGE_CONFIG.maxFileSize / (1024 * 1024)}MB`,
      code: FileValidationErrorCode.FILE_TOO_LARGE,
    };
  }

  // Check MIME type
  if (
    !STORAGE_CONFIG.allowedMimeTypes.includes(
      file.type as (typeof STORAGE_CONFIG.allowedMimeTypes)[number],
    )
  ) {
    return {
      error: `Invalid file type. Allowed types: ${STORAGE_CONFIG.allowedMimeTypes.join(", ")}`,
      code: FileValidationErrorCode.INVALID_TYPE,
    };
  }

  // Basic file validation
  if (!file.name || file.size === 0) {
    return {
      error: "Invalid file",
      code: FileValidationErrorCode.INVALID_FILE,
    };
  }

  return null;
}

// Encodes in the format the filename's extension names, so the served
// Content-Type matches the bytes.
function encodeAs(image: Sharp, extension: string, quality: number): Sharp {
  switch (extension) {
    case ".png":
      return image.png({ compressionLevel: 6 });
    case ".webp":
      return image.webp({ quality });
    default:
      return image.jpeg({ quality, progressive: true });
  }
}

// The extension comes from the file type, because names like "photo.jfif" or
// "image" would be stored under a name the image route refuses to serve.
function generateFilename(mimeType: string): string {
  const extension =
    mimeType === "image/png"
      ? ".png"
      : mimeType === "image/webp"
        ? ".webp"
        : ".jpg";
  const uniqueId = randomUUID();
  return `${uniqueId}${extension}`;
}

// Save uploaded file and create optimized variants
export async function saveRecipeImage(
  file: File,
  options: SaveRecipeImageOptions = { alreadyEncoded: false },
): Promise<FileUploadResult | FileValidationError> {
  const validation = validateFile(file);
  if (validation) {
    return validation;
  }

  const filename = generateFilename(file.type);
  const filePath = path.join(STORAGE_CONFIG.recipeImagesDir, filename);

  try {
    // Initialize storage if needed
    initializeStorage();

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const source = sharp(buffer);
    const metadata = await source.metadata();
    // Phones store photos sideways with a rotation tag. Encoding drops the tag,
    // so the pixels have to be turned first.
    const image = source.clone().rotate();

    logger.info(
      {
        filename,
        originalName: file.name,
        size: file.size,
        dimensions: `${metadata.width}x${metadata.height}`,
      },
      "Processing recipe image upload",
    );

    const extension = path.extname(filename);
    const variantEntries = Object.entries(STORAGE_CONFIG.imageSizes).map(
      ([sizeName, dimensions]) => ({
        sizeName: sizeName as ImageSize,
        dimensions,
        variantFilename: `${path.parse(filename).name}_${sizeName}${extension}`,
      }),
    );

    const saveOriginal = async () => {
      if (options.alreadyEncoded) {
        await writeFile(filePath, buffer);
        return {
          width: metadata.width,
          height: metadata.height,
          size: file.size,
        };
      }
      return encodeAs(
        image.clone().resize({
          width: STORAGE_CONFIG.maxImageEdge,
          height: STORAGE_CONFIG.maxImageEdge,
          fit: "inside",
          withoutEnlargement: true,
        }),
        extension,
        85,
      ).toFile(filePath);
    };

    // One input, every output written in parallel on libvips threads.
    const [original] = await Promise.all([
      saveOriginal(),
      ...variantEntries.map(({ dimensions, variantFilename }) =>
        encodeAs(
          image.clone().resize(dimensions.width, dimensions.height, {
            fit: "cover",
            position: "center",
          }),
          extension,
          80,
        ).toFile(path.join(STORAGE_CONFIG.recipeImagesDir, variantFilename)),
      ),
    ]);

    const variants = Object.fromEntries(
      variantEntries.map(({ sizeName, variantFilename }) => [
        sizeName,
        variantFilename,
      ]),
    ) as Record<ImageSize, string>;

    const result: FileUploadResult = {
      filename,
      originalName: file.name,
      mimeType: file.type,
      fileSize: original.size,
      width: original.width,
      height: original.height,
      variants,
    };

    logger.info(
      { filename, variants: Object.keys(variants) },
      "Recipe image processed successfully",
    );
    return result;
  } catch (error) {
    logError(logger, "Failed to save recipe image", error, {
      filename,
      originalName: file.name,
    });

    await deleteRecipeImage(filename);

    return {
      error: "Failed to process image. Please try again.",
      code: FileValidationErrorCode.STORAGE_ERROR,
    };
  }
}

// Delete recipe image and all variants
export async function deleteRecipeImage(filename: string): Promise<boolean> {
  if (!isStoredImageName(filename)) {
    logger.warn({ filename }, "Refused to delete a file that isn't a photo");
    return false;
  }
  try {
    const filePath = path.join(STORAGE_CONFIG.recipeImagesDir, filename);

    // Delete main file
    try {
      await unlink(filePath);
    } catch (_error) {
      logger.warn({ filename }, "Main image file not found during deletion");
    }

    // Delete variants
    const baseName = path.parse(filename).name;
    const extension = path.extname(filename);

    for (const sizeName of Object.keys(STORAGE_CONFIG.imageSizes)) {
      const variantFilename = `${baseName}_${sizeName}${extension}`;
      const variantPath = path.join(
        STORAGE_CONFIG.recipeImagesDir,
        variantFilename,
      );

      try {
        await unlink(variantPath);
      } catch {
        // Ignore variant deletion errors
      }
    }

    logger.info({ filename }, "Recipe image and variants deleted successfully");
    return true;
  } catch (error) {
    logError(logger, "Failed to delete recipe image", error, { filename });
    return false;
  }
}

// Get file path for serving
export function getRecipeImagePath(filename: string, size?: ImageSize): string {
  const { name, ext, base } = path.parse(filename);
  return path.join(
    STORAGE_CONFIG.recipeImagesDir,
    size ? `${name}_${size}${ext}` : base,
  );
}
