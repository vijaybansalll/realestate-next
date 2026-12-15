"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { streamMp4BitmapsInWorker } from "@/lib/mp4-frames";
import { cn } from "@/lib/utils";

const WALKTHROUGH_VIDEO = "/video/home-walkthrough.mp4";
const MAX_BITMAP_CACHE_DESKTOP = 240;
const MAX_BITMAP_CACHE_MOBILE = 72;
const SCROLL_SMOOTHING_RATE = 45; // Time-based exponential rate (1/s) used when native scroll runs without Lenis

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Full-bleed scroll-driven architectural walkthrough hero backed by /video/home-walkthrough.mp4.
 * Renders decoded 1280x720 lossless ImageBitmaps 1:1 into a GPU-promoted canvas with smoothed
 * frame pacing so high-refresh scrolling glides with negligible frame drops.
 */
export function HouseWalkthrough() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const wakeLoopRef = useRef<((scrollY?: number) => void) | null>(null);
  const [loadProgress, setLoadProgress] = useState(10);
  const [isHeroReady, setIsHeroReady] = useState(false);
  const [preloaderDismissed, setPreloaderDismissed] = useState(false);

  const lenis = useLenis((instance) => {
    wakeLoopRef.current?.(instance.scroll);
  });

  useEffect(() => {
    if (!lenis) return;
    if (!isHeroReady) {
      lenis.stop();
    } else {
      lenis.start();
    }
    return () => {
      lenis.start();
    };
  }, [lenis, isHeroReady]);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (!section || !sticky || !canvas || !video) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const isMobileViewport = window.innerWidth < 768;
    const maxCacheSize = isMobileViewport
      ? MAX_BITMAP_CACHE_MOBILE
      : MAX_BITMAP_CACHE_DESKTOP;
    const maxSlots = isMobileViewport
      ? MAX_BITMAP_CACHE_MOBILE
      : MAX_BITMAP_CACHE_DESKTOP;

    const ctx = canvas.getContext("2d", { alpha: false });
    const abortController = new AbortController();

    let objectVideoUrl: string | null = null;
    let totalSlots = 0;
    let isStreamComplete = false;
    const bitmapCache = new Map<number, ImageBitmap>();
    let lastFallbackBitmap: ImageBitmap | null = null;

    let hasCanvasPainted = false;
    let readyReported = false;
    let dismissTimer = 0;
    let rafId = 0;
    let lastTickTime = 0;
    let lastLenisAt = 0;
    let targetProgress = 0;
    let displayProgress = 0;
    let lastDrawnIdx = -1;
    let lastVideoSeekTarget = -1;
    let cachedSectionTop = section.getBoundingClientRect().top + window.scrollY;
    let cachedTravel = Math.max(1, section.offsetHeight - sticky.offsetHeight);

    const markHeroReady = () => {
      if (readyReported || abortController.signal.aborted) return;
      readyReported = true;
      setLoadProgress(100);
      setIsHeroReady(true);
      window.clearTimeout(safetyTimer);
      dismissTimer = window.setTimeout(() => {
        if (!abortController.signal.aborted) {
          setPreloaderDismissed(true);
        }
      }, 520);
    };

    const safetyTimer = window.setTimeout(markHeroReady, 5500);

    const updateLayoutMetrics = () => {
      cachedSectionTop = section.getBoundingClientRect().top + window.scrollY;
      cachedTravel = Math.max(1, section.offsetHeight - sticky.offsetHeight);
    };

    const measureTargetProgress = (scrollY = window.scrollY) => {
      targetProgress = clamp((scrollY - cachedSectionTop) / cachedTravel, 0, 1);
    };

    const syncCanvasToBitmap = (bitmap: ImageBitmap) => {
      if (
        bitmap.width > 0 &&
        bitmap.height > 0 &&
        (canvas.width !== bitmap.width || canvas.height !== bitmap.height)
      ) {
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
      }
    };

    const drawBitmap1To1 = (bitmap: ImageBitmap) => {
      if (!ctx || bitmap.width <= 0 || bitmap.height <= 0) return;
      syncCanvasToBitmap(bitmap);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    };

    const touchBitmapCache = (idx: number, bitmap: ImageBitmap) => {
      const previous = bitmapCache.get(idx);
      if (previous && previous !== bitmap) {
        if (previous !== lastFallbackBitmap) {
          previous.close();
        }
        bitmapCache.delete(idx);
      } else if (previous) {
        bitmapCache.delete(idx);
      }
      bitmapCache.set(idx, bitmap);
      while (bitmapCache.size > maxCacheSize) {
        const oldestKey = bitmapCache.keys().next().value;
        if (oldestKey === undefined) break;
        const evicted = bitmapCache.get(oldestKey);
        bitmapCache.delete(oldestKey);
        if (evicted && evicted !== lastFallbackBitmap) {
          evicted.close();
        }
      }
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
      if (lastFallbackBitmap) {
        return { idx: lastDrawnIdx, bmp: lastFallbackBitmap };
      }
      return null;
    };

    const revealCanvasNow = () => {
      if (hasCanvasPainted) return;
      hasCanvasPainted = true;
      canvas.style.opacity = "1";
      video.style.opacity = "0";
      video.pause();
    };

    const setLastFallback = (bmp: ImageBitmap) => {
      if (lastFallbackBitmap && lastFallbackBitmap !== bmp) {
        let inCache = false;
        for (const cached of bitmapCache.values()) {
          if (cached === lastFallbackBitmap) {
            inCache = true;
            break;
          }
        }
        if (!inCache) {
          lastFallbackBitmap.close();
        }
      }
      lastFallbackBitmap = bmp;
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
        drawBitmap1To1(exactBmp);
        lastDrawnIdx = targetIdx;
        setLastFallback(exactBmp);
        return;
      }

      const fallback = findNearestCachedBitmap(targetIdx);
      if (fallback && (fallback.idx !== lastDrawnIdx || force)) {
        drawBitmap1To1(fallback.bmp);
        lastDrawnIdx = fallback.idx;
      }
    };

    const flushVideoSeek = (progress: number) => {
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
      const targetTime = clamp(progress * maxTime, 0, maxTime);
      if (
        Math.abs(targetTime - video.currentTime) > 0.06 &&
        Math.abs(targetTime - lastVideoSeekTarget) > 0.03
      ) {
        lastVideoSeekTarget = targetTime;
        video.currentTime = targetTime;
      }
    };

    const renderAtProgress = (progress: number) => {
      if (hasCanvasPainted) {
        drawCanvasAtProgress(progress);
      } else {
        flushVideoSeek(progress);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      measureTargetProgress(window.scrollY);

      const dt =
        lastTickTime > 0 ? clamp((now - lastTickTime) / 1000, 0.001, 0.05) : 1 / 60;
      lastTickTime = now;

      const diff = targetProgress - displayProgress;
      const isSettled = Math.abs(diff) <= 0.0002;
      if (isSettled) {
        displayProgress = targetProgress;
        lastTickTime = 0;
      } else {
        const alpha = 1 - Math.exp(-SCROLL_SMOOTHING_RATE * dt);
        displayProgress += diff * alpha;
      }

      renderAtProgress(displayProgress);

      if (!isSettled && !reducedMotion && !abortController.signal.aborted) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleNativeTick = () => {
      if (reducedMotion || abortController.signal.aborted || rafId) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const handleLenisScroll = (scrollY?: number) => {
      if (reducedMotion || abortController.signal.aborted) return;
      lastLenisAt = performance.now();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        lastTickTime = 0;
      }
      measureTargetProgress(scrollY);
      displayProgress = targetProgress;
      renderAtProgress(displayProgress);
    };

    wakeLoopRef.current = handleLenisScroll;

    const resizeObserver = new ResizeObserver(() => {
      updateLayoutMetrics();
      measureTargetProgress();
      displayProgress = targetProgress;
      lastTickTime = 0;
      if (hasCanvasPainted) {
        drawCanvasAtProgress(displayProgress, true);
      }
    });
    resizeObserver.observe(section);
    resizeObserver.observe(sticky);

    const supportsWebCodecs =
      typeof VideoDecoder !== "undefined" &&
      typeof EncodedVideoChunk !== "undefined";

    const handleNativeScroll = () => {
      // Skip scheduling a separate RAF when Lenis is actively driving this frame
      if (performance.now() - lastLenisAt < 50) return;
      scheduleNativeTick();
    };
    const handleVideoReady = () => {
      measureTargetProgress();
      displayProgress = targetProgress;
      flushVideoSeek(displayProgress);
      if (reducedMotion || !supportsWebCodecs) {
        markHeroReady();
      }
    };
    const handleVideoSeeked = () => {
      flushVideoSeek(displayProgress);
    };
    window.addEventListener("scroll", handleNativeScroll, { passive: true });
    video.addEventListener("seeked", handleVideoSeeked);
    video.addEventListener("loadeddata", handleVideoReady);

    measureTargetProgress();
    displayProgress = targetProgress;
    if (video.readyState >= 2) {
      flushVideoSeek(displayProgress);
      if (reducedMotion || !supportsWebCodecs) {
        queueMicrotask(markHeroReady);
      }
    }

    const tryActivateCanvasAtCurrentScroll = (slot: number) => {
      if (hasCanvasPainted || totalSlots <= 0 || !ctx) return;
      measureTargetProgress();
      displayProgress = targetProgress;
      const activeSlot = clamp(
        Math.round(displayProgress * (totalSlots - 1)),
        0,
        totalSlots - 1
      );
      if (
        slot !== activeSlot &&
        !bitmapCache.has(activeSlot) &&
        !isStreamComplete
      ) {
        return;
      }

      const bmp =
        bitmapCache.get(activeSlot) ||
        bitmapCache.get(slot) ||
        findNearestCachedBitmap(activeSlot)?.bmp;
      if (!bmp) return;

      drawBitmap1To1(bmp);
      lastDrawnIdx = bitmapCache.has(activeSlot) ? activeSlot : slot;
      lastFallbackBitmap = bmp;
      revealCanvasNow();
    };

    const readResponseWithProgress = async (res: Response): Promise<ArrayBuffer> => {
      const totalBytes = Number(res.headers.get("content-length") || "0");
      if (!res.body || totalBytes <= 0) {
        setLoadProgress((prev) => Math.max(prev, 55));
        return res.arrayBuffer();
      }

      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          const pct = Math.min(72, 10 + Math.round((received / totalBytes) * 62));
          setLoadProgress(pct);
        }
      }

      const merged = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return merged.buffer;
    };

    if (reducedMotion) {
      window.setTimeout(markHeroReady, 180);
    } else if (supportsWebCodecs) {
      fetch(WALKTHROUGH_VIDEO, {
        cache: "force-cache",
        signal: abortController.signal,
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load walkthrough video");
          return readResponseWithProgress(res);
        })
        .then(async (buffer) => {
          if (abortController.signal.aborted) return;
          setLoadProgress((prev) => Math.max(prev, 75));

          await streamMp4BitmapsInWorker(buffer, {
            maxFrames: maxSlots,
            signal: abortController.signal,
            onFrame: (slot, bitmap, slotsTotal) => {
              if (abortController.signal.aborted) {
                bitmap.close();
                return;
              }
              totalSlots = slotsTotal;
              touchBitmapCache(slot, bitmap);

              const minFramesToStart = Math.min(6, Math.max(1, slotsTotal));
              if (!readyReported) {
                const decodePct =
                  75 +
                  Math.min(
                    24,
                    Math.round((bitmapCache.size / minFramesToStart) * 24)
                  );
                setLoadProgress(decodePct);
              }

              if (!hasCanvasPainted) {
                tryActivateCanvasAtCurrentScroll(slot);
              } else {
                const activeSlot = clamp(
                  Math.round(displayProgress * (totalSlots - 1)),
                  0,
                  totalSlots - 1
                );
                if (
                  slot === activeSlot ||
                  Math.abs(slot - activeSlot) < Math.abs(lastDrawnIdx - activeSlot)
                ) {
                  drawCanvasAtProgress(displayProgress, true);
                }
              }

              if (
                hasCanvasPainted &&
                bitmapCache.size >= minFramesToStart
              ) {
                markHeroReady();
              }
            },
            onFallback: () => {
              if (abortController.signal.aborted || !videoRef.current) return;
              const v = videoRef.current;
              objectVideoUrl = URL.createObjectURL(
                new Blob([buffer], { type: "video/mp4" })
              );
              v.src = objectVideoUrl;
              v.addEventListener("loadeddata", markHeroReady, { once: true });
            },
          });

          if (!abortController.signal.aborted) {
            isStreamComplete = true;
            if (!hasCanvasPainted && totalSlots > 0) {
              tryActivateCanvasAtCurrentScroll(totalSlots - 1);
            }
            markHeroReady();
          }
        })
        .catch(() => {
          // Native <video> fallback remains active cleanly
          if (video.readyState >= 2) {
            markHeroReady();
          } else {
            video.addEventListener("loadeddata", markHeroReady, { once: true });
          }
        });
    }

    return () => {
      wakeLoopRef.current = null;
      abortController.abort();
      window.clearTimeout(safetyTimer);
      window.clearTimeout(dismissTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", handleNativeScroll);
      video.removeEventListener("seeked", handleVideoSeeked);
      video.removeEventListener("loadeddata", handleVideoReady);

      for (const bmp of bitmapCache.values()) {
        bmp.close();
      }
      bitmapCache.clear();
      if (lastFallbackBitmap) {
        lastFallbackBitmap.close();
        lastFallbackBitmap = null;
      }

      if (objectVideoUrl) {
        URL.revokeObjectURL(objectVideoUrl);
      }
    };
  }, []);

  return (
    <>
      {!preloaderDismissed && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading architectural walkthrough"
          className={cn(
            "fixed inset-0 z-[120] flex touch-none overscroll-none flex-col items-center justify-center bg-[#171716] px-6 text-[#F1EEE8] transition-opacity duration-500 ease-out",
            isHeroReady ? "pointer-events-none opacity-0" : "opacity-100"
          )}
        >
          <Logo className="h-auto text-[2rem] text-[#F1EEE8] sm:text-[2.5rem]" />

          <div className="mt-8 w-44 overflow-hidden bg-[#F1EEE8]/15 sm:w-56">
            <div
              className="h-[2px] w-full origin-left bg-[#C8A26A] transition-transform duration-200 ease-out"
              style={{ transform: `scaleX(${Math.max(0.08, loadProgress / 100)})` }}
            />
          </div>

          <p className="mt-4 text-[11px] font-medium tracking-[0.2em] text-[#F1EEE8]/65 uppercase tabular-nums">
            Preparing Walkthrough · {Math.round(loadProgress)}%
          </p>
        </div>
      )}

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
          preload="metadata"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full transform-gpu object-cover object-center transition-opacity duration-200 will-change-transform"
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full transform-gpu object-cover object-center opacity-0 transition-opacity duration-200 will-change-transform"
        />

        {/* Subtle Top Contrast Scrim Behind Navbar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#171716]/55 to-transparent"
        />

        {/* Subtle Bottom Contrast Scrim Behind Title Only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#171716]/60 to-transparent"
        />

        {/* Title Only at Bottom Center */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex transform-gpu justify-center px-6 pb-10 text-center sm:px-10 sm:pb-14 lg:px-16 lg:pb-16">
          <h1 className="font-heading text-3xl leading-none font-normal tracking-tight text-[#F1EEE8] sm:text-6xl">
            Custom Home Builders
          </h1>
        </div>
      </div>
    </section>
    </>
  );
}

export default HouseWalkthrough;
