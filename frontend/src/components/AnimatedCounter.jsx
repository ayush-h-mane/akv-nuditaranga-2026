import { useEffect, useRef, useState } from "react";

export function AnimatedCounter({ value = 0, duration = 900, className = "" }) {
  const target = Math.max(0, Number(value) || 0);
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = target;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic for smooth continuous count-up
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = nextVal;
      setDisplay(nextVal);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        currentRef.current = endVal;
        setDisplay(endVal);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return <span className={className}>{display}</span>;
}

export default AnimatedCounter;
