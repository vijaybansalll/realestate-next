"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import { streamMp4BlobsInWorker } from "@/lib/mp4-frames";

const WALKTHROUGH_VIDEO = "/video/home-walkthrough.mp4";
const MAX_BITMAP_CACHE = 128;
const MAX_CONCURRENT_DECODES = 4;
const MAX_CANVAS_WIDTH = 2560;
const MAX_CANVAS_HEIGHT = 1440;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function drawBitmapCover(
  ctx: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  targetW: number,
  targetH: number
) {
  if (targetW <= 0 || targetH <= 0 || bitmap.width <= 0 || bitmap.height <= 0) {
    return;
  }
  const scale = Math.max(targetW / bitmap.width, targetH / bitmap.height);
  const drawW = bitmap.width * scale;
  const drawH = bitmap.height * scale;
  const offsetX = (targetW - drawW) * 0.5;
  const offsetY = (targetH - drawH) * 0.5;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, offsetX, offsetY, drawW, drawH);
}

/**
 * Full-bleed scroll-driven architectural walkthrough hero backed exclusively by /video/home-walkthrough.mp4.
 * Decodes compact frames off the main thread via WebCodecs and keeps them cached in memory so scrolling
 * down and back up stays responsive without showing a separate loading image.
 */
export function HouseWalkthrough() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const wakeLoopRef = useRef<(() => void) | null>(null);

  useLenis(() => {
    wakeLoopRef.current?.();
  });

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (!section || !sticky || !canvas || !video) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = canvas.getContext("2d", { alpha: false });
    const abortController = new AbortController();

    let objectVideoUrl: string | null = null;
    let totalSlots = 0;
    let isStreamComplete = false;
    const frameBlobs: (Blob | undefined)[] = [];
    const bitmapCache = new Map<number, ImageBitmap>();
    const pendingDecodes = new Map<number, Promise<void>>();
    let lastFallbackBitmap: ImageBitmap | null = null;
    let activeDecodeCount = 0;
    const decodeWaiters: (() => void)[] = [];

    let hasCanvasPainted = false;
    let rafId = 0;
    let isRunning = false;
    let targetProgress = 0;
    let lastDrawnIdx = -1;
    let lastVideoSeekTarget = -1;
    let canvasW = 0;
    let canvasH = 0;

    const measureTargetProgress = () => {
      const travel = Math.max(1, section.offsetHeight - sticky.offsetHeight);
      const top = section.getBoundingClientRect().top;
      targetProgress = clamp(-top / travel, 0, 1);
    };

    const syncCanvasSize = () => {
      const rect = sticky.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let nextW = Math.max(2, Math.round(rect.width * dpr));
      let nextH = Math.max(2, Math.round(rect.height * dpr));
      if (nextW > MAX_CANVAS_WIDTH || nextH > MAX_CANVAS_HEIGHT) {
        const downscale = Math.min(
          MAX_CANVAS_WIDTH / nextW,
          MAX_CANVAS_HEIGHT / nextH
        );
        nextW = Math.max(2, Math.round(nextW * downscale));
        nextH = Math.max(2, Math.round(nextH * downscale));
      }
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      canvasW = nextW;
      canvasH = nextH;
    };

    const touchBitmapCache = (idx: number, bitmap: ImageBitmap) => {
      if (bitmapCache.has(idx)) {
        bitmapCache.delete(idx);
      }
      bitmapCache.set(idx, bitmap);
      while (bitmapCache.size > MAX_BITMAP_CACHE) {
        const oldestKey = bitmapCache.keys().next().value;
        if (oldestKey === undefined) break;
        const evicted = bitmapCache.get(oldestKey);
        bitmapCache.delete(oldestKey);
        if (evicted && evicted !== lastFallbackBitmap) {
          evicted.close();
        }
      }
    };

    const acquireDecodeSlot = (): Promise<void> => {
      if (activeDecodeCount < MAX_CONCURRENT_DECODES) {
        activeDecodeCount++;
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        decodeWaiters.push(resolve);
      });
    };

    const releaseDecodeSlot = () => {
      const next = decodeWaiters.shift();
      if (next) {
        next();
      } else {
        activeDecodeCount = Math.max(0, activeDecodeCount - 1);
      }
    };

    const ensureFrameDecoded = (idx: number): Promise<void> => {
      if (idx < 0 || idx >= totalSlots || abortController.signal.aborted) {
        return Promise.resolve();
      }
      const blob = frameBlobs[idx];
      if (!blob) return Promise.resolve();

      const existing = bitmapCache.get(idx);
      if (existing) {
        touchBitmapCache(idx, existing);
        return Promise.resolve();
      }

      const inFlight = pendingDecodes.get(idx);
      if (inFlight) return inFlight;

      const task = acquireDecodeSlot()
        .then(() => {
          if (abortController.signal.aborted) return;
          return createImageBitmap(blob).then((bmp) => {
            if (abortController.signal.aborted) {
              bmp.close();
              return;
            }
            touchBitmapCache(idx, bmp);
          });
        })
        .catch(() => {
          // Skip transient abort during cleanup
        })
        .finally(() => {
          releaseDecodeSlot();
          pendingDecodes.delete(idx);
        });

      pendingDecodes.set(idx, task);
      return task;
    };

    const findNearestCachedBitmap = (
      targetIdx: number
    ): { idx: number; bmp: ImageBitmap } | null => {
      const exact = bitmapCache.get(targetIdx);
      if (exact) return { idx: targetIdx, bmp: exact };

      let nearestIdx = -1;
      let nearest: ImageBitmap | null = null;
      let minDist = Infinity;
      for (const [k, bmp] of bitmapCache) {
        const dist = Math.abs(k - targetIdx);
        if (dist < minDist) {
          minDist = dist;
          nearestIdx = k;
          nearest = bmp;
        }
      }
      if (nearest) return { idx: nearestIdx, bmp: nearest };
      if (lastFallbackBitmap)
        return { idx: lastDrawnIdx, bmp: lastFallbackBitmap };
      return null;
    };

    const revealCanvasNow = () => {
      if (hasCanvasPainted) return;
      hasCanvasPainted = true;
      canvas.style.opacity = "1";
      video.style.opacity = "0";
      video.pause();
    };

    const drawCanvasAtProgress = (progress: number, force = false) => {
      if (!ctx || !hasCanvasPainted || totalSlots <= 0) return;

      const targetIdx = clamp(
        Math.round(progress * (totalSlots - 1)),
        0,
        totalSlots - 1
      );

      if (targetIdx === lastDrawnIdx && !force) return;

      const exactBmp = bitmapCache.get(targetIdx);
      if (exactBmp) {
        ctx.globalAlpha = 1;
        drawBitmapCover(ctx, exactBmp, canvasW, canvasH);
        lastDrawnIdx = targetIdx;
        lastFallbackBitmap = exactBmp;
        return;
      }

      const fallback = findNearestCachedBitmap(targetIdx);
      if (fallback) {
        ctx.globalAlpha = 1;
        drawBitmapCover(ctx, fallback.bmp, canvasW, canvasH);
        lastDrawnIdx = fallback.idx;
      }

      void ensureFrameDecoded(targetIdx).then(() => {
        if (abortController.signal.aborted) return;
        measureTargetProgress();
        const currentIdx = clamp(
          Math.round(targetProgress * (totalSlots - 1)),
          0,
          totalSlots - 1
        );
        if (currentIdx === targetIdx) {
          const decodedBmp = bitmapCache.get(targetIdx);
          if (decodedBmp && ctx) {
            ctx.globalAlpha = 1;
            drawBitmapCover(ctx, decodedBmp, canvasW, canvasH);
            lastDrawnIdx = targetIdx;
            lastFallbackBitmap = decodedBmp;
          }
        }
      });
    };

    const flushVideoSeek = () => {
      if (
        hasCanvasPainted ||
        reducedMotion ||
        video.seeking ||
        video.readyState < 2 ||
        !Number.isFinite(video.duration) ||
        video.duration <= 0
      ) {
        return;
      }
      const maxTime = Math.max(0, video.duration - 0.05);
      const targetTime = clamp(targetProgress * maxTime, 0, maxTime);
      if (
        Math.abs(targetTime - video.currentTime) > 0.04 &&
        Math.abs(targetTime - lastVideoSeekTarget) > 0.02
      ) {
        lastVideoSeekTarget = targetTime;
        video.currentTime = targetTime;
      }
    };

    const tick = () => {
      isRunning = false;
      rafId = 0;

      measureTargetProgress();

      if (hasCanvasPainted) {
        drawCanvasAtProgress(targetProgress);
      } else {
        flushVideoSeek();
      }
    };

    const scheduleTick = () => {
      if (reducedMotion || isRunning) return;
      isRunning = true;
      rafId = window.requestAnimationFrame(tick);
    };

    wakeLoopRef.current = scheduleTick;

    syncCanvasSize();
    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (hasCanvasPainted) {
        drawCanvasAtProgress(targetProgress, true);
      }
    });
    resizeObserver.observe(sticky);

    const handleNativeScroll = () => {
      scheduleTick();
    };
    const handleVideoReady = () => {
      measureTargetProgress();
      flushVideoSeek();
    };
    window.addEventListener("scroll", handleNativeScroll, { passive: true });
    video.addEventListener("seeked", flushVideoSeek);
    video.addEventListener("loadeddata", handleVideoReady);

    measureTargetProgress();
    if (video.readyState >= 2) {
      flushVideoSeek();
    }

    const tryActivateCanvasAtCurrentScroll = (slot: number) => {
      if (hasCanvasPainted || totalSlots <= 0 || !ctx) return;
      measureTargetProgress();
      const activeSlot = clamp(
        Math.round(targetProgress * (totalSlots - 1)),
        0,
        totalSlots - 1
      );
      if (slot !== activeSlot && !frameBlobs[activeSlot] && !isStreamComplete) {
        return;
      }

      const targetToDecode = frameBlobs[activeSlot] ? activeSlot : slot;
      void ensureFrameDecoded(targetToDecode).then(() => {
        if (abortController.signal.aborted || hasCanvasPainted) return;
        const bmp =
          bitmapCache.get(targetToDecode) ||
          findNearestCachedBitmap(targetToDecode)?.bmp;
        if (!bmp) return;
        // Paint the real frame onto the canvas BEFORE fading it in
        ctx.globalAlpha = 1;
        drawBitmapCover(ctx, bmp, canvasW, canvasH);
        lastDrawnIdx = targetToDecode;
        lastFallbackBitmap = bmp;
        revealCanvasNow();
      });
    };

    if (!reducedMotion) {
      fetch(WALKTHROUGH_VIDEO, { signal: abortController.signal })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load walkthrough video");
          return res.arrayBuffer();
        })
        .then(async (buffer) => {
          if (abortController.signal.aborted) return;

          const isMobile = window.innerWidth < 768;
          await streamMp4BlobsInWorker(buffer, {
            maxFrames: isMobile ? 72 : 96,
            maxWidth: isMobile ? 960 : 1280,
            quality: isMobile ? 0.91 : 0.94,
            signal: abortController.signal,
            onFrame: (slot, blob, slotsTotal) => {
              if (abortController.signal.aborted) return;
              totalSlots = slotsTotal;
              frameBlobs[slot] = blob;

              if (!hasCanvasPainted) {
                tryActivateCanvasAtCurrentScroll(slot);
              }

              // Pre-decode frames into bitmapCache so scrolling up/down is instant
              void ensureFrameDecoded(slot).then(() => {
                if (abortController.signal.aborted || !hasCanvasPainted) return;
                measureTargetProgress();
                const activeSlot = clamp(
                  Math.round(targetProgress * (totalSlots - 1)),
                  0,
                  totalSlots - 1
                );
                if (slot === activeSlot) {
                  drawCanvasAtProgress(targetProgress, true);
                }
              });
            },
            onFallback: () => {
              if (abortController.signal.aborted || !videoRef.current) return;
              const v = videoRef.current;
              objectVideoUrl = URL.createObjectURL(
                new Blob([buffer], { type: "video/mp4" })
              );
              v.src = objectVideoUrl;
            },
          });

          if (!abortController.signal.aborted) {
            isStreamComplete = true;
            if (!hasCanvasPainted && totalSlots > 0) {
              tryActivateCanvasAtCurrentScroll(totalSlots - 1);
            }
          }
        })
        .catch(() => {
          // <video> fallback remains active cleanly
        });
    }

    return () => {
      wakeLoopRef.current = null;
      abortController.abort();
      decodeWaiters.splice(0, decodeWaiters.length).forEach((fn) => fn());
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", handleNativeScroll);
      video.removeEventListener("seeked", flushVideoSeek);
      video.removeEventListener("loadeddata", handleVideoReady);

      for (const bmp of bitmapCache.values()) {
        bmp.close();
      }
      bitmapCache.clear();
      if (lastFallbackBitmap) {
        lastFallbackBitmap.close();
        lastFallbackBitmap = null;
      }
      frameBlobs.length = 0;

      if (objectVideoUrl) {
        URL.revokeObjectURL(objectVideoUrl);
      }
    };
  }, []);

  return (
    <section
      id="walkthrough"
      ref={sectionRef}
      className="relative h-[240svh] w-full bg-[#171716] text-[#F1EEE8]"
    >
      <div
        ref={stickyRef}
        className="sticky top-0 h-svh min-h-[34rem] w-full overflow-hidden bg-[#171716]"
      >
        {/* Walkthrough Animation Background Only */}
        <video
          ref={videoRef}
          src={WALKTHROUGH_VIDEO}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200"
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-200"
        />

        {/* Subtle Bottom Contrast Scrim Behind Title Only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#171716]/60 to-transparent"
        />

        {/* Title Only at Bottom Left */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-6 pb-10 sm:px-10 sm:pb-14 lg:px-16 lg:pb-16">
          <h1 className="font-heading text-3xl leading-none font-normal tracking-tight text-[#F1EEE8] sm:text-6xl">
            Custom Home Builders
          </h1>
        </div>
      </div>
    </section>
  );
}

export default HouseWalkthrough;
