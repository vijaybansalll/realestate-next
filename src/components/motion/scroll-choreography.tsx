/**
 * Barrel re-export for architectural scroll choreography primitives.
 * Prefer importing individual files when bundle isolation matters.
 */
export { ARCH_EASE } from "./motion-constants";
export { ScrollProgressRule, SectionScrollRail } from "./scroll-progress";
export { HairlineRule, type HairlineRuleProps } from "./hairline-rule";
export {
  ClipWipeFrame,
  ScrollApertureFrame,
  ScrollDepthLayer,
  type WipeDirection,
} from "./clip-wipe-frame";
export { ScrollWordReveal, TextRollLabel } from "./scroll-word-reveal";
export {
  StaggerTitle,
  type StaggerTitleLine,
  type StaggerTitleProps,
} from "./stagger-title";
