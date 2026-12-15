import { useState, useRef, useEffect } from "react";

// Contagem de valores com animação
export function useAnimatedNumber(
  target: number, duration = 600
) {
  const [value, setValue] = useState(target);
  const currentValue = useRef(target);

  useEffect(() => {
    const startValue = currentValue.current;
    const startTime = performance.now();

    let frame: number;

    const animate = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      const nextValue = startValue + (target - startValue) * eased;

      currentValue.current = nextValue;
      setValue(nextValue);

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      }
    };

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}