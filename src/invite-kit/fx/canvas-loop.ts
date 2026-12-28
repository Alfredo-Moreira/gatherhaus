import { useEffect, type RefObject } from 'react';

export type Frame = {
  ctx: CanvasRenderingContext2D;
  /** CSS pixels. */
  width: number;
  height: number;
  /** Seconds since the last frame, clamped so a resumed tab doesn't jump. */
  dt: number;
  time: number;
};

type LoopOptions = {
  /** Draw one frame. Return false to end the loop (it cleans up after itself). */
  draw: (frame: Frame) => boolean | void;
  /** Runs before the first frame and on every size change. */
  onResize?: (width: number, height: number) => void;
};

/**
 * Runs `draw` every animation frame on a canvas sized to its CSS box (DPR capped at 2). Pauses while
 * the canvas is off screen or the tab is hidden. Returns a function that ends the loop.
 */
export function startCanvasLoop(
  canvas: HTMLCanvasElement,
  { draw, onResize }: LoopOptions,
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = true;
  let running = false;
  let ended = false;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize?.(width, height);
  };

  const tick = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    time += dt;
    ctx.clearRect(0, 0, width, height);
    if (draw({ ctx, width, height, dt, time }) === false) {
      end();
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (ended || running || !visible || document.hidden) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(tick);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const resizeObserver = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (visible) start();
    else pause();
  });
  const onVisibility = () => (document.hidden ? pause() : start());

  function end() {
    if (ended) return;
    ended = true;
    pause();
    resizeObserver.disconnect();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    ctx!.clearRect(0, 0, width, height);
  }

  resize();
  resizeObserver.observe(canvas);
  intersection.observe(canvas);
  document.addEventListener('visibilitychange', onVisibility);
  start();
  return end;
}

/** startCanvasLoop for the lifetime of a component, while `active`. */
export function useCanvasLoop(
  ref: RefObject<HTMLCanvasElement | null>,
  { active, draw, onResize }: LoopOptions & { active: boolean },
) {
  useEffect(() => {
    if (!active || !ref.current) return;
    return startCanvasLoop(ref.current, { draw, onResize });
    // draw/onResize read their state through refs; restarting on every render would reset the loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, active]);
}
