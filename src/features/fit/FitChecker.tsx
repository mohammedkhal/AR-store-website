import { Box, CircleCheck, CircleX, TriangleAlert } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import type { Offer } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { track } from '@/lib/analytics';
import { formatNumber } from '@/lib/format';
import { checkFit, parseCm, type FitCheck, type FitStatus } from './fit.logic';

/** Waits for typing to settle before reporting a check, so one check is one event. */
const TRACK_DELAY_MS = 800;

const TONE: Record<FitStatus, string> = {
  fits: 'bg-primary/10 text-primary',
  tight: 'bg-action/15 text-ink',
  noFit: 'bg-danger/10 text-danger',
};

const ICON = { fits: CircleCheck, tight: TriangleAlert, noFit: CircleX } as const;

/**
 * «بتزبط عندي؟»: the buyer types the width (and, if they like, the depth) of their space and gets
 * fits / tight / doesn't fit at once, the space left on each side, and a sketch to scale.
 */
export function FitChecker({ offer, onSeeInPlace }: { offer: Offer; onSeeInPlace: () => void }) {
  const t = useT();
  const locale = useLocale();
  const widthId = useId();
  const depthId = useId();
  const [widthText, setWidthText] = useState('');
  const [depthText, setDepthText] = useState('');

  const piece = { w: offer.dimensionsCm.w, d: offer.dimensionsCm.d };
  const width = parseCm(widthText);
  const depth = parseCm(depthText) ?? undefined;
  const result = width === null ? null : checkFit(piece, { w: width, d: depth });

  const status = result?.status;
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(
      () => track('fit_check', { offer_id: offer.id, result: status }),
      TRACK_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [offer.id, status, width, depth]);

  const cm = (value: number) => formatNumber(value, locale);
  const message = (check: FitCheck) => {
    if (check.missingWidth > 0) return t('fit.noFit', { missing: cm(check.missingWidth) });
    if (check.missingDepth) return t('fit.depthNoFit', { missing: cm(check.missingDepth) });
    return t(check.status === 'tight' ? 'fit.tight' : 'fit.fits', { left: cm(check.sideGap) });
  };

  const field = (id: string, label: string, value: string, onChange: (v: string) => void) => (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        dir="ltr"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field text-end"
      />
    </div>
  );

  return (
    <div className="mt-5 border-t border-line/70 pt-5">
      <h3 className="font-display text-lg font-semibold text-primary">{t('fit.title')}</h3>
      <p className="mt-1 text-sm text-ink-muted">{t('fit.intro')}</p>
      <div className="mt-3 grid grid-cols-2 items-end gap-3">
        {field(widthId, t('fit.widthLabel'), widthText, setWidthText)}
        {field(depthId, t('fit.depthLabel'), depthText, setDepthText)}
      </div>

      <div role="status" className="mt-4 empty:hidden">
        {result && (
          <div className="animate-fade-in">
            <p
              className={`flex items-start gap-2 rounded-md p-3 font-semibold ${TONE[result.status]}`}
            >
              {(() => {
                const Icon = ICON[result.status];
                return <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />;
              })()}
              {message(result)}
            </p>
          </div>
        )}
      </div>

      {result && width !== null && (
        <>
          <FitSketch
            piece={piece}
            space={{ w: width, d: depth }}
            result={result}
            label={t('fit.sketchLabel', { piece: cm(piece.w), space: cm(width) })}
            unit={t('common.cm')}
            format={cm}
          />
          <button type="button" className="btn-quiet mt-3 w-full" onClick={onSeeInPlace}>
            <Box className="h-4 w-4" aria-hidden="true" />
            {t('fit.seeInPlace')}
          </button>
        </>
      )}
    </div>
  );
}

/** The space from above, to scale: the walls, and the piece centred against the back wall. */
function FitSketch({
  piece,
  space,
  result,
  label,
  unit,
  format,
}: {
  piece: { w: number; d: number };
  space: { w: number; d?: number | undefined };
  result: FitCheck;
  label: string;
  unit: string;
  format: (cm: number) => string;
}) {
  const pieceX = (space.w - piece.w) / 2;
  // Without a depth, draw the side walls a little deeper than the piece, open at the front.
  const roomDepth = space.d ?? piece.d * 1.6;
  const minX = Math.min(0, pieceX);
  const maxX = Math.max(space.w, pieceX + piece.w);
  const width = maxX - minX;
  const height = Math.max(roomDepth, piece.d);
  const pad = width * 0.06;
  const font = width * 0.045;
  const tooBig = result.status === 'noFit';

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${minX - pad} ${-pad} ${width + pad * 2} ${height + pad * 2 + font * 1.5}`}
      className="mt-4 max-h-56 w-full rounded-md bg-bg-deep/50"
    >
      {space.d === undefined ? (
        <path
          d={`M0 ${roomDepth} V0 H${space.w} V${roomDepth}`}
          fill="none"
          className="stroke-ink-muted"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      ) : (
        <rect
          width={space.w}
          height={space.d}
          className="fill-surface stroke-ink-muted"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <rect
        x={pieceX}
        width={piece.w}
        height={piece.d}
        rx={Math.min(piece.w, piece.d) * 0.08}
        className={tooBig ? 'fill-danger/15 stroke-danger' : 'fill-primary/20 stroke-primary'}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {!tooBig &&
        pieceX > font * 2 &&
        [pieceX / 2, space.w - pieceX / 2].map((x) => (
          <text
            key={x}
            x={x}
            y={piece.d / 2}
            fontSize={font}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-ink-muted"
          >
            {format(result.sideGap)}
          </text>
        ))}
      <text
        x={space.w / 2}
        y={height + pad + font}
        fontSize={font}
        textAnchor="middle"
        className="fill-ink"
      >
        {`${format(space.w)} ${unit}`}
      </text>
    </svg>
  );
}
