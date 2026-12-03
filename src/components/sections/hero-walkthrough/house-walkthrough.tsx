"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLenis } from "lenis/react";
import { streamMp4Bitmaps } from "@/lib/mp4-frames";

const WALKTHROUGH_VIDEO = "/video/home-walkthrough.mp4";

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function drawBitmapCover(
  ctx: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  targetW: number,
  targetH: number
) {
  if (
    targetW <= 0 ||
    targetH <= 0 ||
    bitmap.width <= 0 ||
    bitmap.height <= 0
  ) {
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
 * Scroll-driven architectural video hero backed exclusively by /video/home-walkthrough.mp4.
 * Pre-decodes evenly spaced ImageBitmaps into GPU memory via WebCodecs with optical
 * sub-frame blending and an on-demand RAF loop synced cleanly with Lenis.
 */
export function HouseWalkthrough() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const openingOverlayRef = useRef<HTMLDivElement>(null);
  const closingOverlayRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);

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
    const frameSlots: (ImageBitmap | undefined)[] = [];
    let hasFirstCanvasFrame = false;

    let rafId = 0;
    let isRunning = false;
    let lastTimestamp = performance.now();
    let targetProgress = 0;
    let dampedProgress = 0;
    let lastRenderedSlotFloat = -1;
    let lastRenderedTypography = -1;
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
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = Math.max(2, Math.round(rect.width * dpr));
      const nextH = Math.max(2, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      canvasW = nextW;
      canvasH = nextH;
    };

    const findNearestSlot = (targetIdx: number): number => {
      if (frameSlots[targetIdx]) return targetIdx;
      for (let dist = 1; dist < frameSlots.length; dist++) {
        const down = targetIdx - dist;
        if (down >= 0 && frameSlots[down]) return down;
        const up = targetIdx + dist;
        if (up < frameSlots.length && frameSlots[up]) return up;
      }
      return -1;
    };

    const drawCanvasAtProgress = (progress: number, force = false) => {
      if (!ctx || !hasFirstCanvasFrame || totalSlots <= 0) return;

      const exact = clamp(progress, 0, 1) * Math.max(0, totalSlots - 1);
      if (!force && Math.abs(exact - lastRenderedSlotFloat) < 0.015) return;
      lastRenderedSlotFloat = exact;

      const idxA = clamp(Math.floor(exact), 0, totalSlots - 1);
      const idxB = clamp(idxA + 1, 0, totalSlots - 1);
      const frac = exact - idxA;

      const slotA = findNearestSlot(idxA);
      if (slotA < 0) return;
      const bmpA = frameSlots[slotA]!;

      ctx.globalAlpha = 1;
      drawBitmapCover(ctx, bmpA, canvasW, canvasH);

      const bmpB = idxB !== idxA ? frameSlots[idxB] : undefined;
      if (bmpB && slotA === idxA && frac > 0.03) {
        ctx.globalAlpha = frac;
        drawBitmapCover(ctx, bmpB, canvasW, canvasH);
        ctx.globalAlpha = 1;
      }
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

    const applyTypographyAndChrome = (progress: number, force = false) => {
      if (!force && Math.abs(progress - lastRenderedTypography) < 0.0003) {
        return;
      }
      lastRenderedTypography = progress;

      if (openingOverlayRef.current) {
        const fade = clamp((progress - 0.04) / 0.26, 0, 1);
        const eased = easeOutCubic(fade);
        const opacity = Math.max(0, 1 - eased);
        openingOverlayRef.current.style.transform = `translate3d(0, ${(-28 * eased).toFixed(1)}px, 0)`;
        openingOverlayRef.current.style.opacity = opacity.toFixed(3);
        openingOverlayRef.current.style.pointerEvents =
          opacity < 0.2 ? "none" : "auto";
      }

      if (scrollHintRef.current) {
        const hintOpacity = Math.max(0, 1 - clamp(progress / 0.14, 0, 1));
        scrollHintRef.current.style.opacity = hintOpacity.toFixed(3);
        scrollHintRef.current.style.transform = `translate3d(0, ${(-12 * (1 - hintOpacity)).toFixed(1)}px, 0)`;
      }

      if (closingOverlayRef.current) {
        const reveal = clamp((progress - 0.74) / 0.22, 0, 1);
        const eased = easeOutCubic(reveal);
        closingOverlayRef.current.style.transform = `translate3d(0, ${(22 * (1 - eased)).toFixed(1)}px, 0)`;
        closingOverlayRef.current.style.opacity = eased.toFixed(3);
        closingOverlayRef.current.style.pointerEvents =
          eased > 0.2 ? "auto" : "none";
      }

      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      measureTargetProgress();

      const diff = targetProgress - dampedProgress;
      const alpha = 1 - Math.exp(-20 * dt);
      if (Math.abs(diff) < 0.00025) {
        dampedProgress = targetProgress;
      } else {
        dampedProgress += diff * alpha;
      }

      applyTypographyAndChrome(dampedProgress);

      if (hasFirstCanvasFrame) {
        drawCanvasAtProgress(dampedProgress);
      } else {
        flushVideoSeek();
      }

      if (Math.abs(targetProgress - dampedProgress) >= 0.00025) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        isRunning = false;
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (reducedMotion || isRunning) return;
      isRunning = true;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    wakeLoopRef.current = scheduleTick;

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
    applyTypographyAndChrome(dampedProgress, true);

    if (!reducedMotion) {
      fetch(WALKTHROUGH_VIDEO, { signal: abortController.signal })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load walkthrough video");
          return res.arrayBuffer();
        })
        .then(async (buffer) => {
          if (abortController.signal.aborted) return;

          // Keep in-memory Blob URL for <video> until canvas finishes warming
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
          await streamMp4Bitmaps(buffer, {
            targetFrames: isMobile ? 96 : 120,
            maxWidth: isMobile ? 640 : 854,
            signal: abortController.signal,
            onFrame: (slotIndex, bitmap, slotsTotal) => {
              if (abortController.signal.aborted) {
                bitmap.close();
                return;
              }
              totalSlots = slotsTotal;
              frameSlots[slotIndex] = bitmap;

              if (!hasFirstCanvasFrame) {
                hasFirstCanvasFrame = true;
                canvas.style.opacity = "1";
                video.style.opacity = "0";
                video.pause();
                drawCanvasAtProgress(dampedProgress, true);
              } else {
                const targetSlot = Math.round(
                  dampedProgress * Math.max(0, totalSlots - 1)
                );
                if (Math.abs(targetSlot - slotIndex) <= 1) {
                  drawCanvasAtProgress(dampedProgress, true);
                }
              }
            },
          });
        })
        .catch(() => {
          // Seek-locked Blob <video> remains active if WebCodecs is unavailable
        });
    }

    return () => {
      wakeLoopRef.current = null;
      abortController.abort();
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", handleNativeScroll);
      video.removeEventListener("seeked", flushVideoSeek);

      for (const bmp of frameSlots) {
        bmp?.close();
      }
      frameSlots.length = 0;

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
        {/* Background Video / Canvas Animation Only */}
        <video
          ref={videoRef}
          src={WALKTHROUGH_VIDEO}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300"
        />

        {/* Restrained Contrast Gradient for Editorial Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171716]/70 via-transparent to-[#171716]/25"
        />

        {/* Opening Editorial Title & Single Action */}
        <div
          ref={openingOverlayRef}
          className="absolute inset-x-0 bottom-0 z-10 px-6 pb-12 will-change-transform sm:px-10 sm:pb-16 lg:px-16 lg:pb-20"
        >
          <div className="max-w-2xl space-y-5">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#B59A70]" />
              <span className="text-[11px] font-medium tracking-[0.2em] text-[#AAA49A] uppercase">
                CN Estates · Architectural Portfolio
              </span>
            </div>

            <h1 className="font-heading text-5xl leading-[0.95] font-normal tracking-tight text-[#F1EEE8] sm:text-7xl lg:text-[5.25rem]">
              Refined Residences
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-[#DDD8CE] sm:text-base">
              Private residences selected for natural light, material craft, and architectural poise.
            </p>

            <div className="pt-1">
              <Link
                href="/properties"
                className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-[#F1EEE8] px-6 text-xs font-semibold tracking-wide text-[#171716] transition-colors hover:bg-[#DDD8CE]"
              >
                <span>Explore Portfolio</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Quiet Scroll Cue */}
        <div
          ref={scrollHintRef}
          aria-hidden="true"
          className="pointer-events-none absolute right-6 bottom-12 z-10 hidden items-center gap-3 text-[11px] font-medium tracking-[0.18em] text-[#DDD8CE] uppercase will-change-transform sm:flex lg:right-16 lg:bottom-20"
        >
          <span>Scroll to tour</span>
          <span className="h-px w-10 bg-[#B59A70]" />
        </div>

        {/* Closing Chapter Reveal */}
        <div
          ref={closingOverlayRef}
          style={{ opacity: 0, pointerEvents: "none" }}
          className="absolute inset-x-0 bottom-0 z-10 px-6 pb-12 will-change-transform sm:px-10 sm:pb-16 lg:px-16 lg:pb-20"
        >
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <span className="text-[11px] font-medium tracking-[0.2em] text-[#B59A70] uppercase">
                Inside the Residence
              </span>
              <h2 className="font-heading text-3xl leading-tight font-normal tracking-tight text-[#F1EEE8] sm:text-5xl">
                Crafted Around Daylight &amp; Scale
              </h2>
            </div>

            <Link
              href="/properties"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] border border-[#F1EEE8]/30 bg-[#171716]/65 px-5 text-xs font-medium text-[#F1EEE8] backdrop-blur-sm transition-colors hover:border-[#B59A70] hover:text-[#B59A70]"
            >
              <span>View Residences</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Fine Bottom Walkthrough Progress Rule */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2px] bg-[#F1EEE8]/15"
        >
          <div
            ref={progressLineRef}
            style={{ transform: "scaleX(0)" }}
            className="h-full w-full origin-left bg-[#B59A70] will-change-transform"
          />
        </div>
      </div>
    </section>
  );
}

export default HouseWalkthrough;
