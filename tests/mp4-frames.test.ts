import { describe, expect, test } from "bun:test";
import fs from "fs";
import path from "path";
import { computeSampleSlots, parseMp4VideoTrack } from "@/lib/mp4-frames";

describe("MP4 hero walkthrough parser", () => {
  test("extracts H.264 sample headers and keyframes from public/video/home-walkthrough.mp4", () => {
    const mp4Path = path.join(
      process.cwd(),
      "public",
      "video",
      "home-walkthrough.mp4"
    );
    const fileBytes = fs.readFileSync(mp4Path);
    const buffer = fileBytes.buffer.slice(
      fileBytes.byteOffset,
      fileBytes.byteOffset + fileBytes.byteLength
    );

    const track = parseMp4VideoTrack(buffer);
    expect(track).not.toBeNull();
    if (!track) return;

    expect(track.codec.startsWith("avc1.")).toBe(true);
    expect(track.width).toBeGreaterThanOrEqual(1280);
    expect(track.height).toBeGreaterThanOrEqual(720);
    expect(track.samples.length).toBeGreaterThanOrEqual(120);
    expect(track.durationSec).toBeGreaterThan(0);
    expect(track.description.byteLength).toBeGreaterThan(10);

    // Every sample must map safely inside the MP4 buffer
    for (const sample of track.samples) {
      expect(sample.offset).toBeGreaterThan(0);
      expect(sample.size).toBeGreaterThan(0);
      expect(sample.offset + sample.size).toBeLessThanOrEqual(
        fileBytes.byteLength
      );
    }

    // At least the initial frame must be marked as a keyframe
    expect(track.samples[0]?.isKeyframe).toBe(true);
  });

  test("returns null cleanly for invalid buffers", () => {
    const invalid = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]).buffer;
    expect(parseMp4VideoTrack(invalid)).toBeNull();
  });

  test("maps lossless scroll frame slots across the full MP4 range", () => {
    const slots = computeSampleSlots(360, 120);
    expect(slots).toHaveLength(120);
    expect(slots[0]).toBe(0);
    expect(slots[slots.length - 1]).toBe(359);
  });
});
