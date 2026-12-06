import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Picture } from '@/components/ui/Picture';
import { useHistoryDialog } from '@/components/ui/use-history-dialog';
import { useLocale, useT } from '@/i18n/locale-context';
import { textDirection } from '@/i18n/locales';
import { STEP_ZOOM, ZoomableImage } from './ZoomableImage';

export type GallerySlide = { src: string; alt: string; label?: string };

type PhotoGalleryProps = { slides: GallerySlide[]; title: string };

/**
 * Swipeable photos (native scroll snapping, so it follows the finger), thumbnails, and a
 * full-screen view. Arrow buttons and keys follow the reading direction.
 */
export function PhotoGallery({ slides, title }: PhotoGalleryProps) {
  const t = useT();
  const locale = useLocale();
  const rtl = textDirection(locale) === 'rtl';
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const goTo = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const slide = trackRef.current?.children[index];
    if (slide instanceof HTMLElement) {
      slide.scrollIntoView({ behavior, block: 'nearest', inline: 'start' });
    }
    setActive(index);
  };

  // The active slide follows the swipe.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root: track, threshold: 0.6 },
    );
    for (const slide of track.children) observer.observe(slide);
    return () => observer.disconnect();
  }, []);

  const step = (delta: number) => goTo((active + delta + slides.length) % slides.length);
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;
  const arrow =
    'absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-primary shadow-card transition-transform duration-fast active:scale-90 md:flex';

  return (
    <div>
      <div className="group relative overflow-hidden rounded-lg border border-line/70 bg-white">
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-roledescription="carousel"
          aria-label={t('offer.mediaLabel', { title })}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.src}
              data-index={index}
              className="relative aspect-[4/3] w-full shrink-0 snap-start"
              role="group"
              aria-roledescription="slide"
              aria-label={t('offer.photoOf', { n: index + 1, total: slides.length })}
            >
              <button
                type="button"
                onClick={() => setLightbox(true)}
                className="h-full w-full cursor-zoom-in"
                aria-label={`${t('offer.openPhoto')}: ${slide.alt}`}
              >
                <Picture
                  src={slide.src}
                  alt={slide.alt}
                  sizes="(min-width: 1024px) 640px, 100vw"
                  priority={index === 0}
                  imgClassName="h-full w-full object-contain"
                />
              </button>
              {slide.label && (
                <span className="pointer-events-none absolute bottom-3 start-3 rounded-full bg-ink/75 px-3 py-1 text-xs font-semibold text-white">
                  {slide.label}
                </span>
              )}
            </div>
          ))}
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              className={`${arrow} start-3`}
              aria-label={t('offer.prevPhoto')}
            >
              <PrevIcon className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              className={`${arrow} end-3`}
              aria-label={t('offer.nextPhoto')}
            >
              <NextIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
        <span className="pointer-events-none absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-semibold text-primary shadow-card">
          <Expand className="h-3.5 w-3.5" aria-hidden="true" />
          {active + 1} / {slides.length}
        </span>
      </div>

      {slides.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {slides.map((slide, index) => (
            <li key={slide.src} className="shrink-0">
              <button
                type="button"
                onClick={() => goTo(index)}
                aria-current={index === active}
                aria-label={t('offer.photoOf', { n: index + 1, total: slides.length })}
                className={`block h-16 w-20 overflow-hidden rounded-md border-2 bg-white transition-colors duration-fast ${index === active ? 'border-primary' : 'border-transparent opacity-80 hover:opacity-100'}`}
              >
                <Picture
                  src={slide.src}
                  alt=""
                  sizes="80px"
                  imgClassName="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {lightbox && (
        <Lightbox
          onClose={() => setLightbox(false)}
          slides={slides}
          index={active}
          onStep={(delta) => step(delta)}
          rtl={rtl}
        />
      )}
    </div>
  );
}

type LightboxProps = {
  onClose: () => void;
  slides: GallerySlide[];
  index: number;
  onStep: (delta: number) => void;
  rtl: boolean;
};

/**
 * Full-screen photos. Pinch, drag and double tap to zoom; swipe sideways to turn, down to close.
 * Every gesture has a button too, and Back closes it. Mounted only while open.
 */
function Lightbox({ onClose, slides, index, onStep, rtl }: LightboxProps) {
  const t = useT();
  const { ref, requestClose } = useHistoryDialog(onClose);
  const [zoom, setZoom] = useState(1);
  const slide = slides[index];
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;

  const turn = (delta: number) => {
    setZoom(1);
    onStep(delta);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const forward = event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    turn(forward ? 1 : -1);
  };

  const control =
    'flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-fast hover:bg-white/20';

  return (
    <dialog
      ref={ref}
      onKeyDown={onKeyDown}
      aria-label={slide?.alt}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink/95 p-0 backdrop:bg-ink/60 open:flex open:animate-fade-in open:flex-col"
    >
      <div className="flex items-center justify-between gap-2 p-3 text-white">
        <span className="px-2 text-sm font-semibold">
          {t('offer.photoOf', { n: index + 1, total: slides.length })}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setZoom(zoom > 1 ? 1 : STEP_ZOOM)}
            className={control}
            aria-label={zoom > 1 ? t('offer.zoomOut') : t('offer.zoomIn')}
          >
            {zoom > 1 ? (
              <ZoomOut className="h-6 w-6" aria-hidden="true" />
            ) : (
              <ZoomIn className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={requestClose}
            className={control}
            aria-label={t('common.close')}
            autoFocus
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6">
        {slide && (
          <ZoomableImage
            key={slide.src}
            zoom={zoom}
            onZoomChange={setZoom}
            onSwipe={(direction) => {
              if (direction === 'down') return requestClose();
              // In Arabic the next photo sits to the left, so a swipe to the right brings it in.
              const towardsNext = rtl ? direction === 'right' : direction === 'left';
              if (slides.length > 1) turn(towardsNext ? 1 : -1);
            }}
          >
            <Picture
              src={slide.src}
              alt={slide.alt}
              sizes="100vw"
              className="contents"
              imgClassName="max-h-[calc(100dvh-7rem)] max-w-full animate-fade-in rounded-md bg-white object-contain"
            />
          </ZoomableImage>
        )}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => turn(-1)}
              className={`${control} absolute start-3 top-1/2 -translate-y-1/2`}
              aria-label={t('offer.prevPhoto')}
            >
              <PrevIcon className="h-6 w-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => turn(1)}
              className={`${control} absolute end-3 top-1/2 -translate-y-1/2`}
              aria-label={t('offer.nextPhoto')}
            >
              <NextIcon className="h-6 w-6" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
