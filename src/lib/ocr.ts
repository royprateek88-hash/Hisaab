/**
 * Lazy-loads tesseract.js only when an image screenshot is shared for OCR.
 * Keeps the initial app JS bundle small.
 */
export async function extractTextFromScreenshot(imageBlob: Blob): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const result = await worker.recognize(imageBlob);
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}
