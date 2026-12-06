import { Box, Info, Loader2, ScanLine, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Picture } from '@/components/ui/Picture';
import type { Offer } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { useClientValue } from '@/lib/use-client-value';
import { formatNumber } from '@/lib/format';
import { track } from '@/lib/analytics';
import type { ModelViewerElement } from '@/types/model-viewer';

type Status = 'idle' | 'loading' | 'ready' | 'error';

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

type ModelStageProps = { offer: Offer; title: string };

export function ModelStage({ offer, title }: ModelStageProps) {
  const t = useT();
  const locale = useLocale();
  const viewerRef = useRef<ModelViewerElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [canAR, setCanAR] = useState<boolean | null>(null);
  const inApp = useClientValue(isInAppBrowser, false);
  const cover = offer.images[0];
  const { w, d, h } = offer.dimensionsCm;

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || status !== 'loading') return;
    const onLoad = () => {
      setStatus('ready');
      setCanAR(viewer.canActivateAR);
    };
    const onError = () => setStatus('error');
    viewer.addEventListener('load', onLoad);
    viewer.addEventListener('error', onError);
    return () => {
      viewer.removeEventListener('load', onLoad);
      viewer.removeEventListener('error', onError);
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
          <model-viewer
            ref={viewerRef}
            src={offer.glb}
            ios-src={offer.usdz}
            alt={t('offer.mediaLabel', { title })}
            ar
            ar-modes="webxr scene-viewer quick-look"
            ar-scale="fixed"
            camera-controls
            touch-action="pan-y"
            shadow-intensity="1"
            interaction-prompt="auto"
            loading="eager"
          >
            <button
              slot="ar-button"
              type="button"
              onClick={() => track('open_ar', { offer_id: offer.id })}
              className="btn-action absolute inset-x-4 bottom-4 md:inset-x-auto md:end-4"
            >
              <ScanLine className="h-5 w-5" aria-hidden="true" />
              {t('offer.arButton')}
            </button>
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
