"use client";

export { ColorRainLines, type ColorRainLinesProps } from "./canvas/ColorRainLines";
export { Fireworks, type FireworksProps } from "./canvas/Fireworks";
export { GravityParticles, type GravityParticlesProps } from "./canvas/GravityParticles";
export { LinesBeLining, type LinesBeLiningProps } from "./canvas/LinesBeLining";
export { ParticleAttraction, type ParticleAttractionProps } from "./canvas/ParticleAttraction";
export { RainScreen, type RainScreenProps } from "./canvas/RainScreen";
export { RainbowGrid, type RainbowGridProps } from "./canvas/RainbowGrid";
export {
  RainbowLinesOfStraightness,
  type RainbowLinesOfStraightnessProps,
} from "./canvas/RainbowLinesOfStraightness";
export {
  RainbowShinyComets,
  type RainbowShinyCometsProps,
} from "./canvas/RainbowShinyComets";
export {
  RainbowSimpleMotionParticles,
  type RainbowSimpleMotionParticlesProps,
} from "./canvas/RainbowSimpleMotionParticles";
export { RainbowTransfer, type RainbowTransferProps } from "./canvas/RainbowTransfer";
export { Starfield, type StarfieldProps } from "./canvas/Starfield";
export { Campfire, type CampfireProps } from "./Campfire";
export { DEFAULT_WORDS, RandomWords, type RandomWordsProps } from "./RandomWords";
export { DigitalClock3D, type DigitalClock3DProps } from "./clocks/DigitalClock3D";
export { SlideClock, type SlideClockProps } from "./clocks/SlideClock";
export type { ClockProps, ClockValue } from "./clocks/clock";
export { ChillLion, type ChillLionInstructions, type ChillLionProps } from "./three/ChillLion";
export { RacingLines, type RacingLinesProps } from "./three/RacingLines";

export { COMPONENT_ROOT_CLASS } from "./core/classNames";
export { usePrefersReducedMotion } from "./core/hooks";
export { componentStyles, ensureComponentStyles } from "./core/styles";
export type {
  BaseProps,
  CanvasEffectProps,
  CssSize,
  InteractiveProps,
  MotionProps,
  Quality,
  SizeProps,
  SpeedProps,
} from "./core/types";

// Turkish names from the original HTML experiments, kept so old imports still work.
import { ColorRainLines } from "./canvas/ColorRainLines";
import { Fireworks } from "./canvas/Fireworks";
import { GravityParticles } from "./canvas/GravityParticles";
import { RainScreen } from "./canvas/RainScreen";
import { RainbowGrid } from "./canvas/RainbowGrid";
import { Campfire } from "./Campfire";
import { DigitalClock3D } from "./clocks/DigitalClock3D";
import { SlideClock } from "./clocks/SlideClock";
import { ChillLion } from "./three/ChillLion";

/** @deprecated Use `Fireworks`. */
export const HavaiFisek: typeof Fireworks = Fireworks;
/** @deprecated Use `Campfire`. */
export const KampAtesi: typeof Campfire = Campfire;
/** @deprecated Use `SlideClock`. */
export const KapsamliDonerSaat: typeof SlideClock = SlideClock;
/** @deprecated Use `DigitalClock3D`. */
export const DigitalSaat3D: typeof DigitalClock3D = DigitalClock3D;
/** @deprecated Use `GravityParticles`. */
export const YercekimliParcaciklar: typeof GravityParticles = GravityParticles;
/** @deprecated Use `ColorRainLines`. */
export const RenkliAkanCizgiler: typeof ColorRainLines = ColorRainLines;
/** @deprecated Use `RainScreen`. */
export const YagmurEkrani: typeof RainScreen = RainScreen;
/** @deprecated Use `RainbowGrid`. */
export const SidenumChoserRainbowGrid: typeof RainbowGrid = RainbowGrid;
/** @deprecated Use `ChillLion`. */
export const ChillTheLion: typeof ChillLion = ChillLion;
