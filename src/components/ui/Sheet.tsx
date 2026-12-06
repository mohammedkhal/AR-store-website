import { X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useT } from '@/i18n/locale-context';
import { useHistoryDialog } from './use-history-dialog';

type SheetProps = {
  title: ReactNode;
  onClose: () => void;
  /** The body. A function gets `close`, for buttons such as "Show results" or "Done". */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Width on wide screens, where the sheet becomes a centred dialog. */
  size?: 'md' | 'lg';
};

const WIDTH = { md: 'md:max-w-lg', lg: 'md:max-w-3xl' } as const;

/**
 * A bottom sheet on phones and a centred dialog on wide screens. Mount it only while open.
 * Back, Escape, the backdrop, the close button and a downward drag all close it.
 */
export function Sheet({ title, onClose, children, size = 'md' }: SheetProps) {
  const t = useT();
  const titleId = useId();
  const { ref, requestClose, dragHandlers } = useHistoryDialog(onClose);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl bg-surface p-0 text-ink shadow-sheet backdrop:bg-ink/45 open:animate-sheet-in md:inset-0 md:m-auto md:h-fit md:rounded-xl md:open:animate-pop ${WIDTH[size]}`}
    >
      <div
        className="sticky top-0 z-10 touch-none select-none bg-surface px-5 pb-2 pt-3 md:static md:px-7 md:pt-6"
        {...dragHandlers}
      >
        <div
          className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line md:hidden"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-xl font-semibold text-primary md:text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={requestClose}
            className="-me-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-fast hover:bg-primary/5"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-7">
        {typeof children === 'function' ? children(requestClose) : children}
      </div>
    </dialog>
  );
}
