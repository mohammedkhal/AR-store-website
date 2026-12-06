import { Box, Images } from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import type { Offer } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { textOf } from '@/i18n/localized';
import { ModelStage } from './ModelStage';
import { PhotoGallery, type GallerySlide } from './PhotoGallery';

export type MediaTab = 'photos' | 'room';
const TABS: MediaTab[] = ['photos', 'room'];

type OfferMediaProps = {
  offer: Offer;
  title: string;
  tab: MediaTab;
  onTabChange: (tab: MediaTab) => void;
  /** Holds the price from inside AR (Quick Look's banner button). */
  onReserve?: () => void;
};

/** Real photos first; the 3D model and AR in the second tab, loaded only when opened. */
export function OfferMedia({ offer, title, tab, onTabChange, onReserve }: OfferMediaProps) {
  const t = useT();
  const locale = useLocale();
  const tabRefs = useRef<Record<MediaTab, HTMLButtonElement | null>>({ photos: null, room: null });
  // The 3D stage mounts on first open and stays, so switching tabs never reloads the model.
  const [roomMounted, setRoomMounted] = useState(tab === 'room');
  if (tab === 'room' && !roomMounted) setRoomMounted(true);

  const slides: GallerySlide[] = [
    ...offer.images.map((image, index) => ({
      src: image.src,
      alt: image.alt ? textOf(image.alt, locale) : t('offer.imageAlt', { title, n: index + 1 }),
    })),
    ...(offer.fabricCloseupImage
      ? [
          {
            src: offer.fabricCloseupImage.src,
            alt: t('offer.fabric'),
            label: t('offer.fabric'),
          },
        ]
      : []),
  ];

  const labels: Record<MediaTab, { text: string; icon: typeof Box }> = {
    photos: { text: t('offer.photosTab'), icon: Images },
    room: { text: t('offer.roomTab'), icon: Box },
  };

  // Arrow keys move between tabs (WAI-ARIA tabs pattern); Home/End jump to the ends.
  const onKeyDown = (event: KeyboardEvent) => {
    const index = TABS.indexOf(tab);
    const rtl = document.dir === 'rtl';
    const keys: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      Home: -index,
      End: TABS.length - 1 - index,
    };
    const delta = keys[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    const next = TABS[(index + delta + TABS.length) % TABS.length] ?? 'photos';
    onTabChange(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div id="media">
      <div
        role="tablist"
        aria-label={t('offer.mediaLabel', { title })}
        onKeyDown={onKeyDown}
        className="mb-3 grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1"
      >
        {TABS.map((id) => {
          const { text, icon: Icon } = labels[id];
          const selected = tab === id;
          return (
            <button
              key={id}
              ref={(node) => {
                tabRefs.current[id] = node;
              }}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onTabChange(id)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors duration-base ${selected ? 'bg-primary text-primary-on shadow-card' : 'text-primary hover:bg-primary/5'}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{text}</span>
            </button>
          );
        })}
      </div>

      <div id="panel-photos" role="tabpanel" aria-labelledby="tab-photos" hidden={tab !== 'photos'}>
        <PhotoGallery slides={slides} title={title} />
        {offer.videoUrl && (
          <video
            src={offer.videoUrl}
            controls
            preload="none"
            playsInline
            className="mt-3 aspect-video w-full rounded-lg bg-ink"
            aria-label={t('offer.video')}
          />
        )}
      </div>
      <div id="panel-room" role="tabpanel" aria-labelledby="tab-room" hidden={tab !== 'room'}>
        {roomMounted && <ModelStage offer={offer} title={title} onReserve={onReserve} />}
      </div>
    </div>
  );
}
