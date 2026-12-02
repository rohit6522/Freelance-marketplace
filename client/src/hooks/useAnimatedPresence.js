import { useEffect, useRef, useState } from "react";

/**
 * Keeps an animated element mounted while its CSS exit transition (`data-closing="true"`) runs,
 * then unmounts cleanly once `element.getAnimations()` completes (or immediately when no animations run).
 */
export function useAnimatedPresence(isOpen, fallbackTimeoutMs = 350) {
  const [mounted, setMounted] = useState(Boolean(isOpen));
  const [closing, setClosing] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setClosing(false);
    } else if (mounted) {
      setClosing(true);
    }
  }, [isOpen, mounted]);

  useEffect(() => {
    if (!closing || isOpen) return;

    const el = ref.current;
    if (!el || typeof el.getAnimations !== "function") {
      setMounted(false);
      setClosing(false);
      return;
    }

    // Flush computed style so newly applied [data-closing="true"] transitions appear in getAnimations()
    void getComputedStyle(el).opacity;
    const animations = el.getAnimations({ subtree: true });

    if (!animations || animations.length === 0) {
      setMounted(false);
      setClosing(false);
      return;
    }

    let active = true;
    Promise.race([
      Promise.allSettled(animations.map((a) => a.finished)),
      new Promise((resolve) => setTimeout(resolve, fallbackTimeoutMs)),
    ]).then(() => {
      if (active) {
        setMounted(false);
        setClosing(false);
      }
    });

    return () => {
      active = false;
    };
  }, [closing, isOpen, fallbackTimeoutMs]);

  return { mounted, closing, ref };
}
