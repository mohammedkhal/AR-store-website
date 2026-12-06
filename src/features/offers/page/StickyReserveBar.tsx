import { useEffect, useState, type RefObject } from 'react';
import { useT } from '@/i18n/locale-context';

type StickyReserveBarProps = {
  price: string;
  /** The in-page call to action; the bar shows only once it has scrolled out of view above. */
  watchRef: RefObject<HTMLElement | null>;
  disabled: boolean;
  onReserve: () => void;
};

/** The price and the reserve button, always in reach of the thumb on phones. */
export function StickyReserveBar({ price, watchRef, disabled, onReserve }: StickyReserveBarProps) {
  const t = useT();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = watchRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchRef]);

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed inset-x-0 bottom-0 z-sticky border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-sheet backdrop-blur transition-transform duration-base ease-out lg:hidden ${visible ? 'translate-y-0' : 'translate-y-full'}`}
    >
      <div className="page-wrap flex items-center gap-3 py-3">
        <p className="font-display text-xl font-bold">{price}</p>
        <button
          type="button"
          onClick={onReserve}
          disabled={disabled}
          className="btn-action ms-auto flex-1 sm:flex-none"
        >
          {t('offer.reserveSticky')}
        </button>
      </div>
    </div>
  );
}
