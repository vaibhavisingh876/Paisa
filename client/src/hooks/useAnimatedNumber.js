import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly interpolates a numeric value with cubic-out easing.
 * Respects prefers-reduced-motion by jumping directly to the target value.
 */
export function useAnimatedNumber(target, duration = 420) {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const safeTarget = Number.isFinite(target) ? target : 0;
    const from = currentRef.current;

    if (from === safeTarget || prefersReducedMotion()) {
      currentRef.current = safeTarget;
      setDisplay(safeTarget);
      return undefined;
    }

    let frame = 0;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const next = Math.round(from + (safeTarget - from) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        currentRef.current = safeTarget;
        setDisplay(safeTarget);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return display;
}
