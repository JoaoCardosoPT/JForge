import { useLayoutEffect, useRef, useState } from 'react';

const VIEW_TRANSITION_MS = 240;

export default function useCanvasView() {
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [destination, setDestination] = useState(null);
  const frame = useRef(0);

  useLayoutEffect(() => () => cancelAnimationFrame(frame.current), []);

  function stopViewAnimation() {
    cancelAnimationFrame(frame.current);
    setDestination(null);
    setView(view);
  }

  function animateView(nextView) {
    // Repeated clicks add to the requested zoom while the display catches up.
    const target = typeof nextView === 'function' ? nextView(destination ?? view) : nextView;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    cancelAnimationFrame(frame.current);

    if (reducedMotion.matches || (view.x === target.x && view.y === target.y && view.zoom === target.zoom)) {
      setDestination(null);
      setView(target);
      return;
    }

    const start = performance.now();
    setDestination(target);

    function tick(now) {
      const progress = Math.max(0, (now - start) / VIEW_TRANSITION_MS);
      if (progress >= 1 || reducedMotion.matches) {
        setView(target);
        setDestination(null);
        return;
      }

      const eased = 1 - (1 - progress) ** 3;
      setView({
        x: view.x + (target.x - view.x) * eased,
        y: view.y + (target.y - view.y) * eased,
        zoom: view.zoom + (target.zoom - view.zoom) * eased,
      });
      frame.current = requestAnimationFrame(tick);
    }

    frame.current = requestAnimationFrame(tick);
  }

  return { view, targetZoom: destination?.zoom ?? view.zoom, setView, animateView, stopViewAnimation };
}
