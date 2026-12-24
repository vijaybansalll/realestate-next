# CN Estates — Design & Motion System

## Concept Card

```
Idea:        An architectural monograph whose pages unfold like sectional elevation plates as you scroll.
Metaphor:    A physical architectural folio: drafting datums, cut photography plates, darkroom gallery chapters, and a live site atlas.
Signature:   Continuous scroll progression from the 1:1 scrubbed walkthrough hero into word-scrubbed manifesto type, an obsidian filmstrip gallery, a cursor-tracking residence ledger, and sticky material chapters.
Emotion:     Calm authority, tactile craft, and generous museum space in the first 3 seconds.
Motion verb: Settle and reveal into plumb alignment (weighted, never bouncy).
Screenshot:  The obsidian Featured Residences filmstrip or the full-width monumental footer wordmark.
```

## Palette (Named by Role)

- **Light ground (`--background`):** `#ffffff` (gallery plaster white)
- **Ink (`--foreground`):** `#0b0b0a` (deep carbon ink)
- **Muted (`--muted-foreground`):** `#52524e` (warm graphite, AA+ contrast)
- **Line (`--border`):** `#e5e5e2` (architectural drafting hairline)
- **Accent (`--accent`):** `#c9971a` (light) / `#f0c446` (dark) — architectural brass, reserved for active progress rails, primary datum highlights, and interactive floods
- **Gallery Dark Chapter:** `#0b0b0a` surface with `#f5f4f0` ink, `#a8a69e` muted ink, `#262624` hairlines (creates deliberate mid-page tonal contrast in both light and dark modes)

## Typography

- **Display:** `Cormorant` (`--font-display`, weights `300–600`, base heading weight `300` Light) — ultra-sleek, thin, refined architectural display serif with tight negative tracking (`-0.02em` to `-0.03em`) and delicate leading (`0.84–0.96`). No decorative italic highlights.
- **Body & UI:** `Jost` (`--font-instrument-sans`, weights `300–600`) — whisper-thin luxury geometric sans paired at `300` Light for descriptions/body copy and `400` for crisp UI controls, with `tabular-nums` for prices, areas, and live counts.

## Grid, Rhythm & Shape

- 12-column fluid desktop grid with outer gutter `px-5 sm:px-8 lg:px-14`.
- Single sharp architectural shape rule on monograph plates (`rounded-xs` / `2px–4px` framing) to break away from soft SaaS card kits.
- Varied section rhythm: full-bleed sticky hero → airy monumental statement → tight tabular fact band → dark filmstrip showcase → crisp ledger index → asymmetric gallery wall → scroll-aperture atlas → sticky 3-chapter craft narrative → full-bleed split commission CTA → monumental wordmark finale.

## Section Map (10 Distinct Layout Families)

1. `HouseWalkthrough` — Full-bleed sticky scrubbed scene (`240svh`)
2. `StudioManifesto` — Large word-scrubbed statement + asymmetric architectural inset plate
3. `Stats` — 12-column live fact band with monumental numerals (`tabular-nums`)
4. `FeaturedProperties` — Obsidian dark gallery chapter with sticky intro & horizontal filmstrip
5. `ResidenceIndex` — Full-width editorial ledger with spring-physics floating preview plate (inline thumbnails on touch)
6. `FeaturesBento` — Asymmetric museum gallery wall with varied aspect ratios & opposing parallax
7. `PropertiesMapSection` — Offset header opening into a scroll-aperture interactive map
8. `MaterialCraft` — Sticky photographic stage cross-fading across 3 architectural craft chapters
9. `CTA` — Full-bleed 50/50 split commission finale
10. `Footer` — Clean directory columns over a monumental full-width `CN Estates` wordmark

## Motion System

- Shared eases: `ARCH_EASE = [0.22, 1, 0.36, 1]` (entrances/settles), `ARCH_WIPE_EASE = [0.76, 0, 0.24, 1]` (shutter wipes/hairlines).
- Clock: Lenis smooth scroll + `motion/react` GPU-accelerated `transform`, `opacity`, `clip-path`.
- All `useInView` triggers observe unclipped, unscaled outer wrapper refs with `amount: "some"`.
- Hover treatments gated strictly behind `@media (hover: hover) and (pointer: fine)` with `:focus-visible` parity.
- Reduced motion drops scrub drift, shutter travel, and cursor follower motion while keeping every section completely visible.

## Genericness Test Changes

- Dropped equal 3-column card trios and rounded SaaS cards in favor of sharp monograph plates, a full-width ledger with cursor preview, and an asymmetric gallery wall.
- Introduced a dark obsidian gallery chapter mid-page to break uniform light-background monotony.
- Removed decorative `01/02/03` labels and template eyebrow spam above every heading; real location/price/spec data drives every caption.
- Built a monumental full-width footer wordmark rather than a generic 4-column corporate footer.
