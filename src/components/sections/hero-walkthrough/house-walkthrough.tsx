"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { EASE_OUT } from "@/lib/ease";
import { streamMp4BitmapsInWorker } from "@/lib/mp4-frames";
import { setChromeHidden } from "@/lib/transition-chrome";
import { cn } from "@/lib/utils";

const WALKTHROUGH_VIDEO = "/video/home-walkthrough.mp4";
const MAX_BITMAP_CACHE_DESKTOP = 240;
const MAX_BITMAP_CACHE_MOBILE = 72;
const SCROLL_SMOOTHING_RATE = 45; // Time-based exponential rate (1/s) used when native scroll runs without Lenis
const PRELOADER_RUNGS = 5;
const PRELOADER_RUNG_DELAY = 0.1;
const PRELOADER_RUNG_STAGGER = 0.055;
const PRELOADER_RUNG_DURATION = 0.64;
const PRELOADER_LADDER_EASE = [0.76, 0, 0.24, 1] as const;
const HERO_OPEN_EASE = [0.22, 1, 0.36, 1] as const;

let hasCompletedInitialHeroEntry = false;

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
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress: walkthroughProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const headlineParallaxY = useTransform(walkthroughProgress, [0, 1], [0, -68]);
  const headlineScale = useTransform(
    walkthroughProgress,
    [0, 0.85, 1],
    [1, 0.96, 0.92]
  );
  const headlineParallaxOpacity = useTransform(
    walkthroughProgress,
    [0, 0.72, 1],
    [1, 0.92, 0.18]
  );
  const frameExitDim = useTransform(walkthroughProgress, [0.78, 1], [0, 0.35]);
  const scrollCueOpacity = useTransform(walkthroughProgress, [0, 0.09], [1, 0]);
  const scrollCueY = useTransform(walkthroughProgress, [0, 0.09], [0, 10]);
  const [loadProgress, setLoadProgress] = useState(() =>
    hasCompletedInitialHeroEntry ? 100 : 10
  );
  const [isHeroReady, setIsHeroReady] = useState(
    () => hasCompletedInitialHeroEntry
  );
  const [preloaderDismissed, setPreloaderDismissed] = useState(
    () => hasCompletedInitialHeroEntry
  );

  const lenis = useLenis((instance) => {
    wakeLoopRef.current?.(instance.scroll);
  });

  useEffect(() => {
    setChromeHidden("hero-preloader", !preloaderDismissed);
    return () => {
      setChromeHidden("hero-preloader", false);
    };
  }, [preloaderDismissed]);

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
      hasCompletedInitialHeroEntry = true;
      setLoadProgress(100);
      setIsHeroReady(true);
      window.clearTimeout(safetyTimer);
      dismissTimer = window.setTimeout(() => {
        if (!abortController.signal.aborted) {
          setPreloaderDismissed(true);
        }
      }, 1050);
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
        lastTickTime > 0
          ? clamp((now - lastTickTime) / 1000, 0.001, 0.05)
          : 1 / 60;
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

    const readResponseWithProgress = async (
      res: Response
    ): Promise<ArrayBuffer> => {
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
          const pct = Math.min(
            72,
            10 + Math.round((received / totalBytes) * 62)
          );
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

    const attachNativeVideoSrc = () => {
      if (!video.getAttribute("src")) {
        video.setAttribute("src", WALKTHROUGH_VIDEO);
        video.load();
      }
    };

    if (reducedMotion) {
      attachNativeVideoSrc();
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

              const minFramesToStart = Math.min(2, Math.max(1, slotsTotal));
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
                  Math.abs(slot - activeSlot) <
                    Math.abs(lastDrawnIdx - activeSlot)
                ) {
                  drawCanvasAtProgress(displayProgress, true);
                }
              }

              if (hasCanvasPainted && bitmapCache.size >= minFramesToStart) {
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
          attachNativeVideoSrc();
          if (video.readyState >= 2) {
            markHeroReady();
          } else {
            video.addEventListener("loadeddata", markHeroReady, { once: true });
          }
        });
    } else {
      attachNativeVideoSrc();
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
          aria-label="Loading"
          className={cn(
            "fixed inset-0 z-210 touch-none overscroll-none",
            isHeroReady ? "pointer-events-none" : "pointer-events-auto"
          )}
        >
          {/* 5 architectural ladder columns that open upward sequentially when loaded */}
          <div className="grid h-full w-full grid-cols-5 overflow-hidden">
            {Array.from({ length: PRELOADER_RUNGS }, (_, index) => {
              const isLastRung = index === PRELOADER_RUNGS - 1;
              return (
                <motion.div
                  key={index}
                  initial={{ y: "0%" }}
                  animate={{ y: isHeroReady ? "-100%" : "0%" }}
                  transition={{
                    duration: prefersReducedMotion
                      ? 0.14
                      : PRELOADER_RUNG_DURATION,
                    delay:
                      isHeroReady && !prefersReducedMotion
                        ? PRELOADER_RUNG_DELAY + index * PRELOADER_RUNG_STAGGER
                        : 0,
                    ease: PRELOADER_LADDER_EASE,
                  }}
                  onAnimationComplete={() => {
                    if (isHeroReady && isLastRung) {
                      setPreloaderDismissed(true);
                    }
                  }}
                  className="relative h-full w-full transform-gpu bg-card will-change-transform"
                >
                  {isHeroReady && (
                    <>
                      {index > 0 && (
                        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-border" />
                      )}
                      {index < PRELOADER_RUNGS - 1 && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-px bg-border" />
                      )}
                      <div className="absolute inset-x-0 top-0 h-0.5 bg-accent/70" />
                      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-accent/40" />
                    </>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Minimal Initial Preloader: Website Logo + Progress Bar Only */}
          <motion.div
            aria-hidden={isHeroReady}
            initial={false}
            animate={{ opacity: isHeroReady ? 0 : 1 }}
            transition={{ duration: 0.14, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6"
          >
            <Logo className="h-auto text-[2rem] text-foreground sm:text-[2.5rem]" />

            <div className="mt-8 h-0.5 w-44 overflow-hidden bg-border sm:w-56">
              <div
                className="h-full w-full origin-left bg-accent transition-transform duration-200 ease-out"
                style={{
                  transform: `scaleX(${Math.max(0.08, loadProgress / 100)})`,
                }}
              />
            </div>
          </motion.div>
        </div>
      )}

      <section
        id="walkthrough"
        data-page-hero="true"
        ref={sectionRef}
        className="relative h-[240svh] w-full bg-black text-white"
      >
        <div
          ref={stickyRef}
          className="sticky top-0 h-svh min-h-136 w-full overflow-hidden bg-black"
        >
          {/* Walkthrough Animation Background Only */}
          <motion.div
            initial={false}
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : {
                    opacity: isHeroReady ? 1 : 0.65,
                    scale: isHeroReady ? 1 : 1.03,
                  }
            }
            transition={{
              duration: 0.85,
              delay: PRELOADER_RUNG_DELAY + 0.08,
              ease: HERO_OPEN_EASE,
            }}
            className="pointer-events-none absolute inset-0 h-full w-full transform-gpu will-change-transform"
          >
            <video
              ref={videoRef}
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
          </motion.div>

          {/* Top Black Overlay Gradient Behind Transparent Header */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-linear-to-b from-black/70 via-black/35 to-transparent sm:h-40"
          />

          {/* Subtle Bottom Contrast Scrim Behind Editorial Masthead */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[54%] bg-linear-to-t from-black/84 via-black/34 to-transparent"
          />

          {/* Scroll-linked aperture fade easing hero into the monograph (always below z-20 content) */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ opacity: frameExitDim }}
              className="will-change-opacity pointer-events-none absolute inset-0 z-10 bg-black"
            />
          )}

          {/* Sleek Luxury Editorial Title Block (Preserves Walkthrough Scrub & Parallax) */}
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    y: headlineParallaxY,
                    scale: headlineScale,
                    opacity: headlineParallaxOpacity,
                  }
            }
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 grid transform-gpu grid-cols-1 items-end gap-4 px-5 pb-8 will-change-transform sm:gap-6 sm:px-8 sm:pb-14 md:grid-cols-12 md:gap-8 lg:px-14 lg:pb-16"
          >
            <motion.div
              initial={false}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: isHeroReady ? 1 : 0,
                      y: isHeroReady ? 0 : 28,
                    }
              }
              transition={{
                duration: 0.9,
                delay: PRELOADER_RUNG_DELAY + 0.16,
                ease: HERO_OPEN_EASE,
              }}
              className="md:col-span-8"
            >
              <div
                aria-hidden="true"
                className="mb-5 h-px w-12 bg-[#F0C446]/80 sm:mb-6 sm:w-16"
              />
              <h1 className="text-left font-heading text-[clamp(3.15rem,7.6vw,7.4rem)] leading-[0.88] font-light tracking-[-0.025em] text-[#FAF8F3]">
                <span className="block">Custom Home</span>
                <span className="block text-[#F0C446]">Builders</span>
              </h1>
            </motion.div>

            <motion.div
              initial={false}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: isHeroReady ? 1 : 0,
                      y: isHeroReady ? 0 : 18,
                    }
              }
              transition={{
                duration: 0.78,
                delay: PRELOADER_RUNG_DELAY + 0.3,
                ease: HERO_OPEN_EASE,
              }}
              className="flex flex-col items-start gap-5 md:col-span-4 md:border-l md:border-white/20 md:pb-1 md:pl-8"
            >
              <p className="max-w-[29ch] text-[13.5px] leading-[1.68] font-light tracking-[0.015em] text-white/82 sm:text-[15px]">
                Canadian architectural residences crafted for natural light,
                honest timber, and enduring setting.
              </p>

              {/* Quiet horizontal scroll cue that fades as walkthrough begins */}
              {!prefersReducedMotion && (
                <motion.div
                  aria-hidden="true"
                  style={{ opacity: scrollCueOpacity, y: scrollCueY }}
                  className="hidden items-center gap-3 text-[11px] font-light tracking-[0.22em] text-white/75 uppercase sm:flex"
                >
                  <span>Scroll to explore</span>
                  <span className="relative block h-px w-12 overflow-hidden bg-white/25">
                    <motion.span
                      animate={{ x: ["-100%", "100%"] }}
                      transition={{
                        duration: 1.9,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      className="block h-full w-1/2 bg-[#F0C446]"
                    />
                  </span>
                </motion.div>
              )}
            </motion.div>
          </motion.div>

          {/* Walkthrough scroll progress hairline */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ scaleX: walkthroughProgress }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] origin-left bg-[#F0C446]/85 will-change-transform"
            />
          )}
        </div>
      </section>
    </>
  );
}

export default HouseWalkthrough;
