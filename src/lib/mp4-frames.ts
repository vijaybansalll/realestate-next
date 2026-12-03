export interface Mp4Sample {
  offset: number;
  size: number;
  dts: number;
  pts: number;
  duration: number;
  isKeyframe: boolean;
}

export interface Mp4VideoTrack {
  codec: string;
  width: number;
  height: number;
  timescale: number;
  durationSec: number;
  description: Uint8Array;
  samples: Mp4Sample[];
}

interface AtomBox {
  type: string;
  dataStart: number;
  end: number;
}

function readAtoms(
  bytes: Uint8Array,
  view: DataView,
  start: number,
  end: number
): AtomBox[] {
  const atoms: AtomBox[] = [];
  let pos = start;

  while (pos + 8 <= end) {
    let size = view.getUint32(pos);
    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7]
    );
    let headerSize = 8;

    if (size === 1) {
      if (pos + 16 > end) break;
      size = Number(view.getBigUint64(pos + 8));
      headerSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }

    if (size < headerSize || pos + size > end) break;
    atoms.push({ type, dataStart: pos + headerSize, end: pos + size });
    pos += size;
  }

  return atoms;
}

function findAtomPath(
  bytes: Uint8Array,
  view: DataView,
  start: number,
  end: number,
  path: string[]
): AtomBox | null {
  const atoms = readAtoms(bytes, view, start, end);
  for (const atom of atoms) {
    if (atom.type === path[0]) {
      if (path.length === 1) return atom;
      const found = findAtomPath(
        bytes,
        view,
        atom.dataStart,
        atom.end,
        path.slice(1)
      );
      if (found) return found;
    }
  }
  return null;
}

/**
 * Parses an ISO-BMFF MP4 container in-memory and extracts the primary H.264 video track sample table.
 */
export function parseMp4VideoTrack(buffer: ArrayBuffer): Mp4VideoTrack | null {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  const moov = findAtomPath(bytes, view, 0, bytes.length, ["moov"]);
  if (!moov) return null;

  const traks = readAtoms(bytes, view, moov.dataStart, moov.end).filter(
    (a) => a.type === "trak"
  );

  let videoTrak: AtomBox | null = null;
  for (const trak of traks) {
    const hdlr = findAtomPath(bytes, view, trak.dataStart, trak.end, [
      "mdia",
      "hdlr",
    ]);
    if (!hdlr || hdlr.end - hdlr.dataStart < 12) continue;
    const handler = String.fromCharCode(
      bytes[hdlr.dataStart + 8],
      bytes[hdlr.dataStart + 9],
      bytes[hdlr.dataStart + 10],
      bytes[hdlr.dataStart + 11]
    );
    if (handler === "vide") {
      videoTrak = trak;
      break;
    }
  }

  if (!videoTrak) return null;

  const mdhd = findAtomPath(bytes, view, videoTrak.dataStart, videoTrak.end, [
    "mdia",
    "mdhd",
  ]);
  if (!mdhd) return null;

  const mdhdVer = bytes[mdhd.dataStart];
  const timescale =
    mdhdVer === 0
      ? view.getUint32(mdhd.dataStart + 12)
      : view.getUint32(mdhd.dataStart + 20);
  const mdhdDuration =
    mdhdVer === 0
      ? view.getUint32(mdhd.dataStart + 16)
      : Number(view.getBigUint64(mdhd.dataStart + 24));

  const stbl = findAtomPath(bytes, view, videoTrak.dataStart, videoTrak.end, [
    "mdia",
    "minf",
    "stbl",
  ]);
  if (!stbl) return null;

  const stsd = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["stsd"]);
  const stsz = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["stsz"]);
  const stsc = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["stsc"]);
  const stts = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["stts"]);
  const stco = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["stco"]);
  const co64 = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["co64"]);
  const ctts = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["ctts"]);
  const stss = findAtomPath(bytes, view, stbl.dataStart, stbl.end, ["stss"]);

  if (!stsd || !stsz || !stsc || !stts || (!stco && !co64)) return null;

  const sampleEntryStart = stsd.dataStart + 8;
  if (sampleEntryStart + 86 > stsd.end) return null;

  const entrySize = view.getUint32(sampleEntryStart);
  const entryEnd = Math.min(stsd.end, sampleEntryStart + entrySize);
  const format = String.fromCharCode(
    bytes[sampleEntryStart + 4],
    bytes[sampleEntryStart + 5],
    bytes[sampleEntryStart + 6],
    bytes[sampleEntryStart + 7]
  );

  if (format !== "avc1" && format !== "avc3") return null;

  const width = view.getUint16(sampleEntryStart + 32);
  const height = view.getUint16(sampleEntryStart + 34);

  const avcC = readAtoms(bytes, view, sampleEntryStart + 86, entryEnd).find(
    (a) => a.type === "avcC"
  );
  if (!avcC || avcC.end - avcC.dataStart < 7) return null;

  const profile = bytes[avcC.dataStart + 1].toString(16).padStart(2, "0");
  const compat = bytes[avcC.dataStart + 2].toString(16).padStart(2, "0");
  const level = bytes[avcC.dataStart + 3].toString(16).padStart(2, "0");
  const codec = `avc1.${profile}${compat}${level}`;
  const description = new Uint8Array(buffer.slice(avcC.dataStart, avcC.end));

  // Sample sizes (stsz)
  const constantSampleSize = view.getUint32(stsz.dataStart + 4);
  const sampleCount = view.getUint32(stsz.dataStart + 8);
  const sizes = new Uint32Array(sampleCount);
  if (constantSampleSize > 0) {
    sizes.fill(constantSampleSize);
  } else {
    for (let i = 0; i < sampleCount; i++) {
      sizes[i] = view.getUint32(stsz.dataStart + 12 + i * 4);
    }
  }

  // Chunk offsets (stco or co64)
  const chunkOffsets: number[] = [];
  if (stco) {
    const count = view.getUint32(stco.dataStart + 4);
    for (let i = 0; i < count; i++) {
      chunkOffsets.push(view.getUint32(stco.dataStart + 8 + i * 4));
    }
  } else if (co64) {
    const count = view.getUint32(co64.dataStart + 4);
    for (let i = 0; i < count; i++) {
      chunkOffsets.push(Number(view.getBigUint64(co64.dataStart + 8 + i * 8)));
    }
  }

  // Sample-to-chunk offsets (stsc)
  const stscCount = view.getUint32(stsc.dataStart + 4);
  const stscRuns: { firstChunk: number; samplesPerChunk: number }[] = [];
  for (let i = 0; i < stscCount; i++) {
    const off = stsc.dataStart + 8 + i * 12;
    stscRuns.push({
      firstChunk: view.getUint32(off),
      samplesPerChunk: view.getUint32(off + 4),
    });
  }

  const offsets = new Float64Array(sampleCount);
  let sampleCursor = 0;
  for (let cIdx = 0; cIdx < chunkOffsets.length && sampleCursor < sampleCount; cIdx++) {
    const chunkNumber = cIdx + 1;
    let runIdx = 0;
    while (
      runIdx + 1 < stscRuns.length &&
      stscRuns[runIdx + 1].firstChunk <= chunkNumber
    ) {
      runIdx++;
    }
    const countInChunk = stscRuns[runIdx]?.samplesPerChunk ?? 0;
    let byteCursor = chunkOffsets[cIdx];
    for (let k = 0; k < countInChunk && sampleCursor < sampleCount; k++) {
      offsets[sampleCursor] = byteCursor;
      byteCursor += sizes[sampleCursor];
      sampleCursor++;
    }
  }

  // Decode durations & DTS (stts)
  const sttsCount = view.getUint32(stts.dataStart + 4);
  const durations = new Uint32Array(sampleCount);
  let sttsIdx = 0;
  for (let i = 0; i < sttsCount && sttsIdx < sampleCount; i++) {
    const off = stts.dataStart + 8 + i * 8;
    const count = view.getUint32(off);
    const delta = view.getUint32(off + 4);
    for (let k = 0; k < count && sttsIdx < sampleCount; k++) {
      durations[sttsIdx++] = delta;
    }
  }

  // Composition offsets (ctts)
  const ctsOffsets = new Int32Array(sampleCount);
  if (ctts) {
    const cttsVer = bytes[ctts.dataStart];
    const cttsCount = view.getUint32(ctts.dataStart + 4);
    let cttsIdx = 0;
    for (let i = 0; i < cttsCount && cttsIdx < sampleCount; i++) {
      const off = ctts.dataStart + 8 + i * 8;
      const count = view.getUint32(off);
      const offsetVal =
        cttsVer === 0 ? view.getUint32(off + 4) : view.getInt32(off + 4);
      for (let k = 0; k < count && cttsIdx < sampleCount; k++) {
        ctsOffsets[cttsIdx++] = offsetVal;
      }
    }
  }

  // Sync / Keyframes (stss)
  const keyframeSet = new Set<number>();
  if (stss) {
    const count = view.getUint32(stss.dataStart + 4);
    for (let i = 0; i < count; i++) {
      keyframeSet.add(view.getUint32(stss.dataStart + 8 + i * 4) - 1);
    }
  } else {
    keyframeSet.add(0);
  }

  const samples: Mp4Sample[] = new Array(sampleCount);
  let dts = 0;
  for (let i = 0; i < sampleCount; i++) {
    const dur = durations[i] || 1;
    samples[i] = {
      offset: offsets[i],
      size: sizes[i],
      dts,
      pts: dts + ctsOffsets[i],
      duration: dur,
      isKeyframe: keyframeSet.has(i),
    };
    dts += dur;
  }

  return {
    codec,
    width,
    height,
    timescale,
    durationSec: timescale > 0 ? mdhdDuration / timescale : 0,
    description,
    samples,
  };
}

/**
 * Streams evenly spaced pre-decoded ImageBitmaps straight from an MP4 buffer via WebCodecs
 * with zero intermediate JPEG encode/decode overhead so scroll scrubbing runs at 60/120fps.
 */
export async function streamMp4Bitmaps(
  buffer: ArrayBuffer,
  options: {
    targetFrames?: number;
    maxWidth?: number;
    signal?: AbortSignal;
    onFrame?: (slotIndex: number, bitmap: ImageBitmap, totalSlots: number) => void;
  } = {}
): Promise<{ width: number; height: number; totalSlots: number } | null> {
  if (
    typeof VideoDecoder === "undefined" ||
    typeof EncodedVideoChunk === "undefined" ||
    typeof createImageBitmap === "undefined"
  ) {
    return null;
  }

  const track = parseMp4VideoTrack(buffer);
  if (!track || track.samples.length === 0) return null;

  const {
    targetFrames = 120,
    maxWidth = 854,
    signal,
    onFrame,
  } = options;

  const support = await VideoDecoder.isConfigSupported({
    codec: track.codec,
    description: track.description,
    codedWidth: track.width,
    codedHeight: track.height,
  });
  if (!support.supported) return null;

  const scale = Math.min(1, maxWidth / track.width);
  const targetWidth = Math.max(2, Math.round(track.width * scale));
  const targetHeight = Math.max(2, Math.round(track.height * scale));

  const totalSamples = track.samples.length;
  const totalSlots = Math.min(totalSamples, targetFrames);
  const slotBySample = new Map<number, number>();
  for (let slot = 0; slot < totalSlots; slot++) {
    const sampleIdx =
      totalSlots === 1
        ? 0
        : Math.min(
            totalSamples - 1,
            Math.round((slot * (totalSamples - 1)) / (totalSlots - 1))
          );
    slotBySample.set(sampleIdx, slot);
  }

  let emittedIndex = 0;
  let inFlightFrames = 0;
  let decoderError: unknown = null;
  const pendingBitmapTasks: Promise<void>[] = [];

  const decoder = new VideoDecoder({
    output: (frame) => {
      const idx = emittedIndex++;
      const slot = slotBySample.get(idx);

      if (slot === undefined || signal?.aborted) {
        frame.close();
        return;
      }

      inFlightFrames += 1;
      const task = createImageBitmap(frame, {
        resizeWidth: targetWidth,
        resizeHeight: targetHeight,
        resizeQuality: "medium",
      })
        .then((bitmap) => {
          if (signal?.aborted) {
            bitmap.close();
            return;
          }
          onFrame?.(slot, bitmap, totalSlots);
        })
        .catch(() => {
          // Ignore aborted bitmap snapshots during teardown
        })
        .finally(() => {
          frame.close();
          inFlightFrames -= 1;
        });

      pendingBitmapTasks.push(task);
    },
    error: (err) => {
      decoderError = err;
    },
  });

  decoder.configure({
    codec: track.codec,
    description: track.description,
    codedWidth: track.width,
    codedHeight: track.height,
    optimizeForLatency: false,
  });

  const bytes = new Uint8Array(buffer);
  try {
    for (const sample of track.samples) {
      if (signal?.aborted || decoderError) break;

      while (
        (decoder.decodeQueueSize > 8 || inFlightFrames > 6) &&
        !signal?.aborted &&
        !decoderError
      ) {
        await new Promise((resolve) => setTimeout(resolve, 4));
      }

      if (signal?.aborted || decoderError) break;

      decoder.decode(
        new EncodedVideoChunk({
          type: sample.isKeyframe ? "key" : "delta",
          timestamp: Math.round((sample.pts / track.timescale) * 1_000_000),
          duration: Math.round((sample.duration / track.timescale) * 1_000_000),
          data: bytes.subarray(sample.offset, sample.offset + sample.size),
        })
      );
    }

    if (!signal?.aborted && !decoderError) {
      await decoder.flush();
    }
    await Promise.all(pendingBitmapTasks);
  } finally {
    if (decoder.state !== "closed") {
      decoder.close();
    }
  }

  if (signal?.aborted || decoderError) {
    return null;
  }

  return { width: targetWidth, height: targetHeight, totalSlots };
}
