import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react';

export const MAX_ZOOM = 4;
/** The zoom a double tap or the zoom button jumps to. */
export const STEP_ZOOM = 2.5;

/** A swipe needs this many px to count; a downward one closes, a sideways one turns the photo. */
const SWIPE_CLOSE_PX = 110;
const SWIPE_TURN_PX = 60;
/** Movement under this many px is a tap; two taps within the delay are a double tap. */
const TAP_SLOP_PX = 8;
const DOUBLE_TAP_MS = 300;

type Transform = { scale: number; x: number; y: number };
type Point = { x: number; y: number };

type Gesture =
  | { kind: 'pinch'; startDistance: number; startScale: number }
  | { kind: 'pan'; start: Point; base: Transform }
  | { kind: 'swipe'; start: Point };

const RESTING: Transform = { scale: 1, x: 0, y: 0 };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function paint(
  frame: HTMLElement | null,
  { scale, x, y }: Transform,
  opacity = 1,
  animate = false,
) {
  if (!frame) return;
  frame.style.transition = animate
    ? 'transform var(--duration-base) var(--ease-out), opacity var(--duration-base) ease-out'
    : 'none';
  frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  frame.style.opacity = String(opacity);
}

type ZoomableImageProps = {
  children: ReactNode;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  /** A one-finger swipe while not zoomed in. */
  onSwipe: (direction: 'down' | 'left' | 'right') => void;
};

/**
 * Pinch to zoom, drag to look around once zoomed, double tap to zoom in or out, and swipe when
 * not zoomed: down to close, sideways to turn the photo. The lightbox's buttons do the same.
 */
export function ZoomableImage({ children, zoom, onZoomChange, onSwipe }: ZoomableImageProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const live = useRef<Transform>(RESTING);
  const down = useRef<Point>({ x: 0, y: 0 });
  const lastTap = useRef(0);
  const lastPointerType = useRef('mouse');

  const show = (next: Transform, opacity = 1, animate = false) => {
    live.current = next;
    paint(frameRef.current, next, opacity, animate);
  };

  // Zoom chosen outside a gesture (buttons, double tap): animate to it.
  useLayoutEffect(() => {
    if (live.current.scale === zoom) return;
    const next = zoom === 1 ? RESTING : { ...live.current, scale: zoom };
    live.current = next;
    paint(frameRef.current, next, 1, true);
  }, [zoom]);

  const toggleZoom = () => onZoomChange(live.current.scale > 1 ? 1 : STEP_ZOOM);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPointerType.current = event.pointerType;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    const [a, b] = [...pointers.current.values()];
    if (a && b) {
      gesture.current = {
        kind: 'pinch',
        startDistance: distance(a, b),
        startScale: live.current.scale,
      };
      return;
    }
    down.current = point;
    gesture.current =
      live.current.scale > 1
        ? { kind: 'pan', start: point, base: live.current }
        : { kind: 'swipe', start: point };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = gesture.current;
    if (current?.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const scale = clamp(
        (current.startScale * distance(a, b)) / current.startDistance,
        1,
        MAX_ZOOM,
      );
      show({ ...live.current, scale });
    } else if (current?.kind === 'pan') {
      show({
        scale: current.base.scale,
        x: current.base.x + event.clientX - current.start.x,
        y: current.base.y + event.clientY - current.start.y,
      });
    } else if (current?.kind === 'swipe') {
      const dx = event.clientX - current.start.x;
      const dy = event.clientY - current.start.y;
      // A downward drag fades the photo; a sideways drag follows the finger a little.
      if (dy > Math.abs(dx)) show({ scale: 1, x: 0, y: dy }, 1 - Math.min(0.6, dy / 400));
      else show({ scale: 1, x: dx / 2, y: 0 });
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const ended = gesture.current;
    pointers.current.delete(event.pointerId);
    const [rest] = [...pointers.current.values()];
    if (rest) {
      // One finger lifted from a pinch: carry on as a pan with the other.
      gesture.current = { kind: 'pan', start: rest, base: live.current };
      return;
    }
    gesture.current = null;

    const dx = event.clientX - down.current.x;
    const dy = event.clientY - down.current.y;
    const tapped = ended?.kind !== 'pinch' && Math.hypot(dx, dy) < TAP_SLOP_PX;
    if (tapped) {
      const double = event.timeStamp - lastTap.current < DOUBLE_TAP_MS;
      lastTap.current = double ? 0 : event.timeStamp;
      // A mouse double-click arrives as its own event below.
      if (double && event.pointerType !== 'mouse') toggleZoom();
      else if (ended?.kind === 'swipe') show(RESTING, 1, true);
      return;
    }

    if (ended?.kind === 'swipe') {
      if (dy > SWIPE_CLOSE_PX && dy > Math.abs(dx)) return onSwipe('down');
      if (Math.abs(dx) > SWIPE_TURN_PX && Math.abs(dx) > dy) onSwipe(dx < 0 ? 'left' : 'right');
      show(RESTING, 1, true);
      return;
    }

    // After a pinch or a pan: back to 1× when pinched nearly flat, else keep the fingers' zoom.
    if (live.current.scale < 1.05) {
      show(RESTING, 1, true);
      if (zoom !== 1) onZoomChange(1);
    } else if (live.current.scale !== zoom) {
      onZoomChange(live.current.scale);
    }
  };

  return (
    <div
      className="flex h-full w-full touch-none select-none items-center justify-center overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => {
        // Touch double taps are handled above; this is the mouse.
        if (lastPointerType.current === 'mouse') toggleZoom();
      }}
    >
      <div ref={frameRef} className="flex max-h-full max-w-full items-center justify-center">
        {children}
      </div>
    </div>
  );
}
