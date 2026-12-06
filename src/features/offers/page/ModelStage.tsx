import { Box, Info, Loader2, RotateCcw, Ruler, ScanLine, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Picture } from '@/components/ui/Picture';
import type { Offer } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { useClientValue } from '@/lib/use-client-value';
import { formatNumber } from '@/lib/format';
import { track } from '@/lib/analytics';
import type { ARStatus, ModelViewerElement } from '@/types/model-viewer';
import { arSources } from './ar-sources';
import { boxPoints, DimensionLines, ModelHotspots, type BoxPoints } from './ModelOverlays';

type Status = 'idle' | 'loading' | 'ready' | 'error';

/** Camera distance, as a share of the distance that just frames the model. It steps back while
 *  the size labels show, so the labels around the model stay inside the frame. model-viewer
 *  stops zooming out at 100% unless allowed further, hence MAX_ORBIT. */
const cameraRadius = (showSizes: boolean) => (showSizes ? '140%' : '105%');
const MAX_ORBIT = 'auto auto 160%';

/** The opening camera: straight on, a little from above. Reset alternates with a hair-different
 *  angle, because setting the same value again is ignored. */
const startOrbit = (showSizes: boolean, nudged = false) =>
  `${nudged ? '0.01deg' : '0deg'} 75deg ${cameraRadius(showSizes)}`;

/** Loads the 3D viewer only when asked: it is the heaviest thing on the site. */
async function loadModelViewer() {
  // Decoders come from this site, not a third-party CDN (see public/vendor/draco).
  window.ModelViewerElement = {
    ...window.ModelViewerElement,
    dracoDecoderLocation: '/vendor/draco/',
  };
  await import('@google/model-viewer');
}

/** Instagram's and Facebook's in-app browsers can't open AR: the visitor has to leave them. */
let inAppBrowser: boolean | undefined;
const isInAppBrowser = () => (inAppBrowser ??= /Instagram|FBAN|FBAV/i.test(navigator.userAgent));

type ModelStageProps = {
  offer: Offer;
  title: string;
  /** Holds the price. Quick Look's banner button calls it; without it there is no button. */
  onReserve?: () => void;
};

export function ModelStage({ offer, title, onReserve }: ModelStageProps) {
  const t = useT();
  const locale = useLocale();
  const viewerRef = useRef<ModelViewerElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [canAR, setCanAR] = useState<boolean | null>(null);
  const [box, setBox] = useState<BoxPoints | null>(null);
  const [showSizes, setShowSizes] = useState(false);
  const [arStatus, setArStatus] = useState<ARStatus>('not-presenting');
  const inApp = useClientValue(isInAppBrowser, false);
  const cover = offer.images[0];
  const { w, d, h } = offer.dimensionsCm;
  const sources = arSources(offer, {
    sizes: t('offer.arSizes', { w, d, h }),
    title,
    action: onReserve && t('offer.reserveSticky'),
  });

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || status !== 'loading') return;
    const onLoad = () => {
      setStatus('ready');
      setCanAR(viewer.canActivateAR);
      setBox(boxPoints(viewer));
    };
    const onError = () => setStatus('error');
    viewer.addEventListener('load', onLoad);
    viewer.addEventListener('error', onError);
    return () => {
      viewer.removeEventListener('load', onLoad);
      viewer.removeEventListener('error', onError);
    };
  }, [status]);

  // Keep the latest callback without re-adding the listeners on every render.
  const reserveRef = useRef(onReserve);
  useEffect(() => {
    reserveRef.current = onReserve;
  }, [onReserve]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || status !== 'ready') return;
    const onStatus = (event: Event) =>
      setArStatus((event as CustomEvent<{ status: ARStatus }>).detail.status);
    const onBannerButton = () => reserveRef.current?.();
    viewer.addEventListener('ar-status', onStatus);
    viewer.addEventListener('quick-look-button-tapped', onBannerButton);
    return () => {
      viewer.removeEventListener('ar-status', onStatus);
      viewer.removeEventListener('quick-look-button-tapped', onBannerButton);
    };
  }, [status]);

  const start = async () => {
    track('open_3d', { offer_id: offer.id });
    setStatus('loading');
    try {
      await loadModelViewer();
    } catch {
      setStatus('error');
    }
  };

  const showViewer = status === 'loading' || status === 'ready';

  const resetView = () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.cameraTarget = 'auto auto auto';
    viewer.fieldOfView = 'auto';
    const start = startOrbit(showSizes);
    viewer.cameraOrbit = viewer.cameraOrbit === start ? startOrbit(showSizes, true) : start;
  };

  const setSizes = (next: boolean) => {
    setShowSizes(next);
    // Keep the angle the visitor turned to; only step back or in.
    const viewer = viewerRef.current;
    if (!viewer) return;
    const { theta, phi } = viewer.getCameraOrbit();
    viewer.cameraOrbit = `${theta}rad ${phi}rad ${cameraRadius(next)}`;
  };

  const toggleSizes = () => {
    const next = !showSizes;
    setSizes(next);
    track('toggle_dimensions', { offer_id: offer.id, on: next });
  };

  const openAR = () => {
    track('open_ar', { offer_id: offer.id });
    // AR in the browser shows the sizes too. They go in before AR starts, so model-viewer
    // hides them with its own labels until the piece is placed.
    if (!showSizes) flushSync(() => setSizes(true));
    void viewerRef.current?.activateAR();
  };

  return (
    <div>
      {inApp && (
        <p className="mb-3 flex items-start gap-2 rounded-md bg-action/10 px-4 py-3 text-sm font-medium text-action-deep">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t('offer.instagramBanner')}
        </p>
      )}

      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-line/70 bg-gradient-to-b from-surface to-bg-deep">
        {showViewer ? (
          // model-viewer places hotspots from the left, so it lays out LTR; its labels and buttons
          // keep the page's direction.
          <model-viewer
            dir="ltr"
            ref={viewerRef}
            src={sources.src}
            ios-src={sources.iosSrc}
            alt={t('offer.mediaLabel', { title })}
            ar
            ar-modes="webxr scene-viewer quick-look"
            ar-scale="fixed"
            camera-controls
            camera-orbit={startOrbit(false)}
            max-camera-orbit={MAX_ORBIT}
            touch-action="pan-y"
            onDoubleClick={resetView}
            shadow-intensity="1"
            interaction-prompt="auto"
            loading="eager"
          >
            {showSizes && box && (
              <DimensionLines viewerRef={viewerRef} points={box} offer={offer} ar={arStatus} />
            )}
            {offer.hotspots && <ModelHotspots offer={offer} hotspots={offer.hotspots} />}
            {/* The AR button lives under the stage, where it never covers the model; this empty
                slot keeps model-viewer from adding its own. */}
            <span slot="ar-button" hidden />
          </model-viewer>
        ) : (
          <button
            type="button"
            onClick={start}
            className="group absolute inset-0 flex flex-col items-center justify-center gap-3 p-6"
          >
            {cover && (
              <Picture
                src={cover.src}
                alt=""
                sizes="(min-width: 1024px) 640px, 100vw"
                className="contents"
                imgClassName="absolute inset-0 h-full w-full object-contain p-6 opacity-40 mix-blend-multiply"
              />
            )}
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-on shadow-lift transition-transform duration-base ease-out group-hover:scale-105">
              <Box className="h-7 w-7" aria-hidden="true" />
            </span>
            <span className="relative font-display text-lg font-semibold text-primary">
              {status === 'error' ? t('offer.modelError') : t('offer.loadModel')}
            </span>
            <span className="relative text-sm text-ink-muted" dir="ltr">
              {formatNumber(w, locale)} × {formatNumber(d, locale)} × {formatNumber(h, locale)}{' '}
              {t('common.cm')}
            </span>
          </button>
        )}

        {status === 'ready' && (
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <button
              type="button"
              aria-pressed={showSizes}
              onClick={toggleSizes}
              className="chip min-h-[40px] bg-surface/95 shadow-card aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-on"
            >
              <Ruler className="h-4 w-4" aria-hidden="true" />
              {showSizes ? t('offer.hideDimensions') : t('offer.showDimensions')}
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label={t('offer.resetView')}
              title={t('offer.resetView')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface/95 text-primary shadow-card transition-transform duration-fast active:scale-95"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {status === 'loading' && (
          <p
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 font-semibold text-primary"
          >
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            {t('offer.modelLoading')}
          </p>
        )}
      </div>

      {status === 'ready' && canAR && (
        <button type="button" onClick={openAR} className="btn-action mt-3 w-full sm:w-auto">
          <ScanLine className="h-5 w-5" aria-hidden="true" />
          {t('offer.arButton')}
        </button>
      )}

      <p className="mt-3 text-sm text-ink-muted">
        {status === 'error' ? (
          <span className="flex items-start gap-2 text-danger">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('offer.modelError')}
          </span>
        ) : canAR === false ? (
          t('offer.arUnsupported')
        ) : (
          t('offer.arHint')
        )}
      </p>
    </div>
  );
}
