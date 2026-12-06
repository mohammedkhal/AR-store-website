import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Hotspot, Offer } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { textDirection } from '@/i18n/locales';
import { pickText } from '@/i18n/localized';
import { track } from '@/lib/analytics';
import { formatNumber } from '@/lib/format';
import type { ARStatus, ModelViewerElement, Vector3 } from '@/types/model-viewer';

/** Metres the size labels sit away from the model, so they never cover it. */
const LABEL_GAP_M = 0.06;

type Corner = 'frontLeft' | 'frontRight' | 'backRight' | 'topBackRight';
type Axis = 'w' | 'd' | 'h';

/** The edges drawn: width along the front, depth along the right, height up the back. */
const LINES: [Corner, Corner][] = [
  ['frontLeft', 'frontRight'],
  ['frontRight', 'backRight'],
  ['backRight', 'topBackRight'],
];

const position = ({ x, y, z }: Vector3) => `${x}m ${y}m ${z}m`;

export type BoxPoints = ReturnType<typeof boxPoints>;

/** Corner and label points of the model's bounding box (+Z is the front the camera faces). */
export function boxPoints(viewer: ModelViewerElement) {
  const c = viewer.getBoundingBoxCenter();
  const s = viewer.getDimensions();
  const x = s.x / 2;
  const y = s.y / 2;
  const z = s.z / 2;
  const corners: Record<Corner, Vector3> = {
    frontLeft: { x: c.x - x, y: c.y - y, z: c.z + z },
    frontRight: { x: c.x + x, y: c.y - y, z: c.z + z },
    backRight: { x: c.x + x, y: c.y - y, z: c.z - z },
    topBackRight: { x: c.x + x, y: c.y + y, z: c.z - z },
  };
  const labels: Record<Axis, Vector3> = {
    w: { x: c.x, y: c.y - y, z: c.z + z + LABEL_GAP_M },
    d: { x: c.x + x + LABEL_GAP_M, y: c.y - y, z: c.z },
    h: { x: c.x + x + LABEL_GAP_M, y: c.y, z: c.z - z },
  };
  return { corners, labels };
}

/**
 * Width, depth and height drawn on the model, labelled with the offer's measured sizes in cm.
 * Rendered inside <model-viewer> once the model has loaded. In AR in the browser the labels
 * stay on the placed piece; the phone's own AR apps can't show them (see ar-sources.ts).
 */
export function DimensionLines({
  viewerRef,
  points,
  offer,
  ar,
}: {
  viewerRef: RefObject<ModelViewerElement | null>;
  points: BoxPoints;
  offer: Offer;
  ar: ARStatus;
}) {
  const t = useT();
  const locale = useLocale();
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const inAR = ar === 'session-started' || ar === 'object-placed';

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    // Lines follow the projected corners every time the camera moves.
    const draw = () => {
      LINES.forEach(([from, to], i) => {
        const line = lineRefs.current[i];
        const a = viewer.queryHotspot(`hotspot-dim-${from}`)?.canvasPosition;
        const b = viewer.queryHotspot(`hotspot-dim-${to}`)?.canvasPosition;
        if (!line || !a || !b) return;
        line.setAttribute('x1', String(a.x));
        line.setAttribute('y1', String(a.y));
        line.setAttribute('x2', String(b.x));
        line.setAttribute('y2', String(b.y));
      });
    };
    // In AR the phone itself moves the camera, without camera-change events: follow every frame.
    let frame = requestAnimationFrame(function tick() {
      draw();
      if (inAR) frame = requestAnimationFrame(tick);
    });
    viewer.addEventListener('camera-change', draw);
    return () => {
      cancelAnimationFrame(frame);
      viewer.removeEventListener('camera-change', draw);
    };
  }, [viewerRef, points, inAR]);

  const sizes: Record<Axis, number> = {
    w: offer.dimensionsCm.w,
    d: offer.dimensionsCm.d,
    h: offer.dimensionsCm.h,
  };
  const axisLabel: Record<Axis, string> = {
    w: t('offer.width'),
    d: t('offer.depth'),
    h: t('offer.height'),
  };

  return (
    <>
      {(Object.keys(points.corners) as Corner[]).map((corner) => (
        <span
          key={corner}
          slot={`hotspot-dim-${corner}`}
          data-position={position(points.corners[corner])}
          className="pointer-events-none block h-2 w-2 rounded-full bg-primary"
          aria-hidden="true"
        />
      ))}
      {(Object.keys(points.labels) as Axis[]).map((axis) => (
        <span
          key={axis}
          slot={`hotspot-label-${axis}`}
          dir={textDirection(locale)}
          data-position={position(points.labels[axis])}
          className="pointer-events-none block whitespace-nowrap rounded-full bg-surface/95 px-2 py-0.5 text-xs font-bold text-primary shadow-card"
        >
          <span className="sr-only">{axisLabel[axis]}: </span>
          {formatNumber(sizes[axis], locale)} {t('common.cm')}
        </span>
      ))}
      {/* While AR looks for the floor, model-viewer hides the labels; the lines wait with them. */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        visibility={ar === 'session-started' ? 'hidden' : undefined}
        aria-hidden="true"
      >
        {LINES.map(([from, to], i) => (
          <line
            key={`${from}-${to}`}
            ref={(node) => {
              lineRefs.current[i] = node;
            }}
            className="stroke-primary"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        ))}
      </svg>
    </>
  );
}

/** The showroom's notes on the model (the fabric, the legs), each opening a short note. */
export function ModelHotspots({ offer, hotspots }: { offer: Offer; hotspots: Hotspot[] }) {
  const locale = useLocale();
  const [openId, setOpenId] = useState<string | null>(null);

  return hotspots.map((hotspot) => {
    const label = pickText(hotspot.label, locale);
    const note = hotspot.note ? pickText(hotspot.note, locale) : null;
    const open = openId === hotspot.id;
    return (
      <button
        key={hotspot.id}
        type="button"
        slot={`hotspot-note-${hotspot.id}`}
        dir={textDirection(locale)}
        data-position={hotspot.position}
        data-normal={hotspot.normal}
        aria-expanded={note ? open : undefined}
        onClick={() => {
          setOpenId(open ? null : hotspot.id);
          if (!open) track('open_hotspot', { offer_id: offer.id, hotspot: hotspot.id });
        }}
        className="block max-w-[14rem] rounded-full bg-surface/95 px-3 py-1.5 text-start text-xs font-semibold text-primary shadow-card transition-transform duration-fast active:scale-95 data-[visible=false]:opacity-0"
      >
        <span lang={label.lang}>{label.text}</span>
        {open && note && (
          <span lang={note.lang} className="mt-1 block font-normal text-ink">
            {note.text}
          </span>
        )}
      </button>
    );
  });
}
