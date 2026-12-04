"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import { streamMp4BlobsInWorker } from "@/lib/mp4-frames";

const WALKTHROUGH_VIDEO = "/video/home-walkthrough.mp4";
const MAX_BITMAP_CACHE = 48;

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
  ctx.drawImage(bitmap, offsetX, offsetY, drawW, drawH);
}

/**
 * Full-bleed scroll-driven architectural walkthrough hero backed exclusively by /video/home-walkthrough.mp4.
 * Decodes all native frames off the main thread via a WebCodecs worker and draws crisp 1:1 frames onto
 * a Retina canvas without cross-frame ghosting blur or background photos.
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
    const frameBlobs: (Blob | undefined)[] = [];
    const bitmapCache = new Map<number, ImageBitmap>();
    const pendingDecodes = new Map<number, Promise<void>>();
    let lastFallbackBitmap: ImageBitmap | null = null;

    let hasFirstCanvasFrame = false;
    let isSectionVisible = true;
    let rafId = 0;
    let isRunning = false;
    let lastTimestamp = performance.now();
    let targetProgress = 0;
    let dampedProgress = 0;
    let prevProgress = 0;
    let lastDrawnIdx = -1;
    let lastWarmedIdx = -1;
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
      const nextW = Math.max(2, Math.round(rect.width * dpr));
      const nextH = Math.max(2, Math.round(rect.height * dpr));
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

    const ensureFrameDecoded = (idx: number): Promise<void> => {
      if (idx < 0 || idx >= totalSlots) return Promise.resolve();
      const blob = frameBlobs[idx];
      if (!blob) return Promise.resolve();

      const existing = bitmapCache.get(idx);
      if (existing) {
        touchBitmapCache(idx, existing);
        return Promise.resolve();
      }

      const inFlight = pendingDecodes.get(idx);
      if (inFlight) return inFlight;

      const task = createImageBitmap(blob)
        .then((bmp) => {
          if (abortController.signal.aborted) {
            bmp.close();
            return;
          }
          touchBitmapCache(idx, bmp);
        })
        .catch(() => {
          // Skip transient abort during cleanup
        })
        .finally(() => {
          pendingDecodes.delete(idx);
        });

      pendingDecodes.set(idx, task);
      return task;
    };

    const findNearestCachedBitmap = (targetIdx: number): ImageBitmap | null => {
      const exact = bitmapCache.get(targetIdx);
      if (exact) return exact;

      let nearest: ImageBitmap | null = null;
      let minDist = Infinity;
      for (const [k, bmp] of bitmapCache) {
        const dist = Math.abs(k - targetIdx);
        if (dist < minDist) {
          minDist = dist;
          nearest = bmp;
        }
      }
      return nearest || lastFallbackBitmap;
    };

    const warmWindowAround = (centerIdx: number, direction: 1 | -1) => {
      if (centerIdx === lastWarmedIdx) return;
      lastWarmedIdx = centerIdx;

      void ensureFrameDecoded(centerIdx);
      for (let offset = 1; offset <= 14; offset++) {
        const ahead = centerIdx + offset * direction;
        if (ahead >= 0 && ahead < totalSlots) {
          void ensureFrameDecoded(ahead);
        }
        if (offset <= 6) {
          const behind = centerIdx - offset * direction;
          if (behind >= 0 && behind < totalSlots) {
            void ensureFrameDecoded(behind);
          }
        }
      }
    };

    const drawCanvasAtProgress = (progress: number, force = false) => {
      if (!ctx || !hasFirstCanvasFrame || totalSlots <= 0) return;

      const targetIdx = clamp(
        Math.round(progress * (totalSlots - 1)),
        0,
        totalSlots - 1
      );
      const direction: 1 | -1 = progress >= prevProgress ? 1 : -1;
      prevProgress = progress;

      warmWindowAround(targetIdx, direction);

      if (targetIdx === lastDrawnIdx && !force) return;

      const exactBmp = bitmapCache.get(targetIdx);
      if (exactBmp) {
        ctx.globalAlpha = 1;
        drawBitmapCover(ctx, exactBmp, canvasW, canvasH);
        lastDrawnIdx = targetIdx;
        lastFallbackBitmap = exactBmp;
        return;
      }

      const fallbackBmp = findNearestCachedBitmap(targetIdx);
      if (fallbackBmp) {
        ctx.globalAlpha = 1;
        drawBitmapCover(ctx, fallbackBmp, canvasW, canvasH);
      }

      void ensureFrameDecoded(targetIdx).then(() => {
        if (abortController.signal.aborted) return;
        const currentIdx = clamp(
          Math.round(dampedProgress * (totalSlots - 1)),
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
        hasFirstCanvasFrame ||
        reducedMotion ||
        video.seeking ||
        !Number.isFinite(video.duration) ||
        video.duration <= 0
      ) {
        return;
      }
      const maxTime = Math.max(0, video.duration - 0.05);
      const targetTime = clamp(dampedProgress * maxTime, 0, maxTime);
      if (
        Math.abs(targetTime - video.currentTime) > 0.04 &&
        Math.abs(targetTime - lastVideoSeekTarget) > 0.02
      ) {
        lastVideoSeekTarget = targetTime;
        video.currentTime = targetTime;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      measureTargetProgress();

      const diff = targetProgress - dampedProgress;
      const alpha = 1 - Math.exp(-22 * dt);
      if (Math.abs(diff) < 0.0002) {
        dampedProgress = targetProgress;
      } else {
        dampedProgress += diff * alpha;
      }

      if (hasFirstCanvasFrame) {
        drawCanvasAtProgress(dampedProgress);
      } else {
        flushVideoSeek();
      }

      if (Math.abs(targetProgress - dampedProgress) >= 0.0002) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        isRunning = false;
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (reducedMotion || isRunning) return;
      if (!isSectionVisible && lastDrawnIdx !== -1) return;
      isRunning = true;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    wakeLoopRef.current = scheduleTick;

    let visibilityObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      visibilityObserver = new IntersectionObserver(
        (entries) => {
          const visible = Boolean(entries[0]?.isIntersecting);
          isSectionVisible = visible;
          if (visible) {
            scheduleTick();
          }
        },
        { rootMargin: "200px 0px" }
      );
      visibilityObserver.observe(section);
    }

    syncCanvasSize();
    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (hasFirstCanvasFrame) {
        drawCanvasAtProgress(dampedProgress, true);
      }
    });
    resizeObserver.observe(sticky);

    const handleNativeScroll = () => {
      scheduleTick();
    };
    window.addEventListener("scroll", handleNativeScroll, { passive: true });
    video.addEventListener("seeked", flushVideoSeek);

    measureTargetProgress();
    dampedProgress = targetProgress;

    if (!reducedMotion) {
      fetch(WALKTHROUGH_VIDEO, { signal: abortController.signal })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load walkthrough video");
          return res.arrayBuffer();
        })
        .then(async (buffer) => {
          if (abortController.signal.aborted) return;

          // Keep in-memory Blob URL for <video> fallback before/if WebCodecs finishes
          objectVideoUrl = URL.createObjectURL(
            new Blob([buffer], { type: "video/mp4" })
          );
          if (videoRef.current && !hasFirstCanvasFrame) {
            const currentPos = videoRef.current.currentTime;
            videoRef.current.src = objectVideoUrl;
            videoRef.current.addEventListener(
              "loadedmetadata",
              () => {
                if (videoRef.current && currentPos > 0) {
                  videoRef.current.currentTime = currentPos;
                }
              },
              { once: true }
            );
          }

          const isMobile = window.innerWidth < 768;
          await streamMp4BlobsInWorker(buffer, {
            maxFrames: isMobile ? 240 : 360,
            maxWidth: isMobile ? 960 : 1280,
            quality: isMobile ? 0.88 : 0.9,
            signal: abortController.signal,
            onFrame: (slot, blob, slotsTotal) => {
              if (abortController.signal.aborted) return;
              totalSlots = slotsTotal;
              frameBlobs[slot] = blob;

              const activeSlot = clamp(
                Math.round(dampedProgress * Math.max(0, totalSlots - 1)),
                0,
                Math.max(0, totalSlots - 1)
              );

              if (!hasFirstCanvasFrame && (slot === activeSlot || slot === 0)) {
                void ensureFrameDecoded(slot).then(() => {
                  if (abortController.signal.aborted || hasFirstCanvasFrame)
                    return;
                  hasFirstCanvasFrame = true;
                  canvas.style.opacity = "1";
                  video.style.opacity = "0";
                  video.pause();
                  drawCanvasAtProgress(dampedProgress, true);
                });
              } else if (
                hasFirstCanvasFrame &&
                Math.abs(activeSlot - slot) <= 10
              ) {
                void ensureFrameDecoded(slot).then(() => {
                  if (!abortController.signal.aborted && slot === activeSlot) {
                    drawCanvasAtProgress(dampedProgress, true);
                  }
                });
              }
            },
          });
        })
        .catch(() => {
          // Seek-locked Blob <video> remains active cleanly
        });
    }

    return () => {
      wakeLoopRef.current = null;
      abortController.abort();
      if (rafId) window.cancelAnimationFrame(rafId);
      visibilityObserver?.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("scroll", handleNativeScroll);
      video.removeEventListener("seeked", flushVideoSeek);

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
