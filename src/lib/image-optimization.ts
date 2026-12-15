import sharp from "sharp";

export const DEFAULT_MAX_IMAGE_WIDTH = 1920;
export const DEFAULT_MAX_IMAGE_HEIGHT = 1440;
export const DEFAULT_IMAGE_QUALITY = 82;

export interface OptimizeImageOptions {
  mimeType?: string;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export interface OptimizedImageResult {
  buffer: Buffer;
  contentType: string;
  extension: string;
  originalBytes: number;
  optimizedBytes: number;
  savedPercent: number;
  width?: number;
  height?: number;
  wasResized: boolean;
}

/**
 * Optimizes an uploaded property image using sharp:
 * - Applies EXIF orientation before stripping metadata for privacy and smaller payloads
 * - Constrains oversized dimensions inside 1920x1440 without upscaling small images
 * - Encodes to modern WebP with high visual fidelity for fast catalog delivery
 */
export async function optimizePropertyImageBuffer(
  input: Buffer | ArrayBuffer | Uint8Array,
  options: OptimizeImageOptions = {}
): Promise<OptimizedImageResult> {
  const inputBuffer = Buffer.isBuffer(input)
    ? input
    : input instanceof ArrayBuffer
      ? Buffer.from(input)
      : Buffer.from(input.buffer, input.byteOffset, input.byteLength);

  const originalBytes = inputBuffer.byteLength;
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_IMAGE_WIDTH;
  const maxHeight = options.maxHeight ?? DEFAULT_MAX_IMAGE_HEIGHT;
  const quality = options.quality ?? DEFAULT_IMAGE_QUALITY;

  const source = sharp(inputBuffer, { failOn: "error" });
  const metadata = await source.metadata();

  const srcWidth = metadata.width ?? 0;
  const srcHeight = metadata.height ?? 0;
  const needsResize = srcWidth > maxWidth || srcHeight > maxHeight;

  const pipeline = sharp(inputBuffer, { failOn: "error" })
    .rotate()
    .resize({
      width: maxWidth,
      height: maxHeight,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality,
      effort: 4,
    });

  const { data: optimizedBuffer, info } = await pipeline.toBuffer({
    resolveWithObject: true,
  });

  // If the upload was already an unresized WebP that is smaller than re-encoding,
  // strip metadata while keeping the compact original WebP if smaller.
  const isAlreadyWebp =
    metadata.format === "webp" || options.mimeType === "image/webp";
  const shouldKeepOriginalWebp =
    isAlreadyWebp &&
    !needsResize &&
    optimizedBuffer.byteLength >= originalBytes;

  const finalBuffer = shouldKeepOriginalWebp ? inputBuffer : optimizedBuffer;
  const optimizedBytes = finalBuffer.byteLength;
  const savedPercent =
    originalBytes > 0
      ? Math.max(
          0,
          Math.round(((originalBytes - optimizedBytes) / originalBytes) * 100)
        )
      : 0;

  return {
    buffer: finalBuffer,
    contentType: "image/webp",
    extension: "webp",
    originalBytes,
    optimizedBytes,
    savedPercent,
    width: shouldKeepOriginalWebp ? metadata.width : info.width,
    height: shouldKeepOriginalWebp ? metadata.height : info.height,
    wasResized: needsResize,
  };
}
