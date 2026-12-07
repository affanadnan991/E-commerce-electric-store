/**
 * Mutable scroll & pointer state read directly inside R3F useFrame.
 * Intentionally avoids React state updates on scroll ticks for 60fps performance.
 */
export const scrollStore = {
  /** Normalized scroll progress across the 3D story container (0..1) */
  progress: 0,
  /** Normalized cursor X (-1..1) for hero parallax */
  pointerX: 0,
  /** Normalized cursor Y (-1..1) for hero parallax */
  pointerY: 0,
  /** True when prefers-reduced-motion: reduce is active */
  reducedMotion: false,
  /** True on narrow mobile viewports (< 768px) */
  isMobile: false,
};
