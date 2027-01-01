import crypto from "node:crypto";
import sharp from "sharp";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function processUpload(file, { maxEdge = 1600 } = {}) {
  if (!(file instanceof File)) {
    const error = new Error("画像を選択してください。");
    error.status = 400;
    throw error;
  }
  if (file.size > 10 * 1024 * 1024) {
    const error = new Error("画像は10MB以下にしてください。");
    error.status = 400;
    throw error;
  }
  if (file.type && !ALLOWED.has(file.type) && !file.type.startsWith("image/")) {
    const error = new Error("JPEG・PNG・WebPの画像を選んでください。");
    error.status = 400;
    throw error;
  }

  const input = Buffer.from(await file.arrayBuffer());
  let output;
  try {
    output = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    const error = new Error("この画像形式は使えません。JPEGかPNGで保存してから選んでください。");
    error.status = 400;
    throw error;
  }

  return {
    buffer: output,
    contentType: "image/webp",
    filename: `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.webp`,
  };
}
