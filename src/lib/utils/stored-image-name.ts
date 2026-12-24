const STORED_IMAGE_NAME = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

// A bare photo filename. Anything with a path in it could reach other files,
// such as the database.
export function isStoredImageName(filename: string): boolean {
  return STORED_IMAGE_NAME.test(filename);
}
