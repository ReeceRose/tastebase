import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { createWorker, OEM, type Worker } from "tesseract.js";
import { createOperationLogger } from "@/lib/logging/logger";

const logger = createOperationLogger("recipe-ocr");

const MIN_OCR_WIDTH = 1600;
// Tesseract downloads its English language data on first use and caches it.
// The default cache is the working directory, which isn't writable in the
// Docker image, so keep it in the temp directory instead.
const OCR_CACHE_DIR = join(tmpdir(), "tastebase-ocr");
const MAX_OCR_WIDTH = 3000;

export interface OcrResult {
  text: string;
  confidence: number;
}

// The first start downloads the language data, so it gets longer than a read.
const WORKER_START_TIMEOUT_MS = 90_000;
const RECOGNIZE_TIMEOUT_MS = 60_000;

let workerPromise: Promise<Worker> | null = null;

// tesseract.js never hears about its worker thread crashing (it listens with
// `onerror`, which Node's Worker doesn't call), so a broken worker leaves its
// promises pending forever. Give up after a while instead.
function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
): Promise<T> {
  let timer: NodeJS.Timeout | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = withTimeout(
      createWorker("eng", OEM.LSTM_ONLY, { cachePath: OCR_CACHE_DIR }),
      WORKER_START_TIMEOUT_MS,
      "The OCR worker didn't start",
    ).catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

async function discardWorker(worker: Worker): Promise<void> {
  workerPromise = null;
  await worker.terminate().catch(() => undefined);
}

// Grayscale, auto-rotate from EXIF, stretch contrast and scale to a width
// Tesseract reads well. Phone photos of cookbooks benefit most from this.
async function prepareImage(image: Buffer): Promise<Buffer> {
  const pipeline = sharp(image).rotate().grayscale().normalize();
  const { width } = await sharp(image).metadata();

  if (width && width < MIN_OCR_WIDTH) {
    pipeline.resize({ width: MIN_OCR_WIDTH, kernel: sharp.kernel.cubic });
  } else if (width && width > MAX_OCR_WIDTH) {
    pipeline.resize({ width: MAX_OCR_WIDTH });
  }

  return pipeline.sharpen().png().toBuffer();
}

function cleanOcrText(text: string): string {
  return text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1)
    .join("\n");
}

export async function extractTextFromImage(image: Buffer): Promise<OcrResult> {
  const startTime = Date.now();
  const worker = await getWorker();
  const prepared = await prepareImage(image);
  const { data } = await withTimeout(
    worker.recognize(prepared),
    RECOGNIZE_TIMEOUT_MS,
    "OCR took too long",
  ).catch(async (error) => {
    await discardWorker(worker);
    throw error;
  });
  const text = cleanOcrText(data.text);

  logger.info(
    {
      textLength: text.length,
      confidence: data.confidence,
      durationMs: Date.now() - startTime,
    },
    "OCR text extraction completed",
  );

  return { text, confidence: data.confidence / 100 };
}
