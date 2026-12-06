import { useEffect, useEffectEvent, useId, useRef, type PointerEvent } from 'react';

/** How far (px) or how fast (px/ms) a downward drag must go to close the sheet. */
const DRAG_CLOSE_DISTANCE = 110;
const DRAG_CLOSE_VELOCITY = 0.6;

const HISTORY_KEY = 'jarrebhaSheet';

/** Whether the current history entry is the one this sheet added. */
const ownsHistoryEntry = (id: string) =>
  (window.history.state as Record<string, unknown> | null)?.[HISTORY_KEY] === id;

/** Closes through history when the sheet added an entry, so Back and the page stay in step. */
function closeSheet(dialog: HTMLDialogElement | null, id: string) {
  if (ownsHistoryEntry(id)) window.history.back();
  else dialog?.close();
}

/**
 * Drives a native modal <dialog> that is mounted only while open, the way phones expect a sheet
 * to behave:
 * - showModal() gives focus trapping, an inert page behind and focus back to the opener;
 * - the phone's Back button closes it: opening adds a history entry (same URL, same router
 *   state), and every way of closing goes back through that entry, so Back never leaves the page
 *   and URL changes the page makes after closing land on the right entry;
 * - dragging the header down closes it, with the close button as the non-gesture way.
 */
export function useHistoryDialog(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const mounted = useRef(false);
  const drag = useRef({ active: false, startY: 0, startTime: 0 });
  const notifyClosed = useEffectEvent(onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    mounted.current = true;
    if (!dialog.open) dialog.showModal();
    if (!ownsHistoryEntry(id)) {
      window.history.pushState({ ...(window.history.state as object), [HISTORY_KEY]: id }, '');
    }

    const handlePop = () => {
      if (!ownsHistoryEntry(id)) dialog.close();
    };
    const handleCancel = (event: Event) => {
      // Escape closes through history like every other way out.
      event.preventDefault();
      closeSheet(dialog, id);
    };
    const handleClick = (event: MouseEvent) => {
      // A click on the backdrop lands on the <dialog> itself, outside its content box.
      if (event.target === dialog) closeSheet(dialog, id);
    };
    const handleClose = () => notifyClosed();

    window.addEventListener('popstate', handlePop);
    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('click', handleClick);
    dialog.addEventListener('close', handleClose);
    return () => {
      mounted.current = false;
      window.removeEventListener('popstate', handlePop);
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('click', handleClick);
      dialog.removeEventListener('close', handleClose);
      // Strict Mode re-runs effects straight away; only a real unmount leaves an entry to remove.
      window.setTimeout(() => {
        if (!mounted.current && ownsHistoryEntry(id)) window.history.back();
      }, 0);
    };
  }, [id]);

  const requestClose = () => closeSheet(ref.current, id);

  const offset = (event: PointerEvent) => Math.max(0, event.clientY - drag.current.startY);

  /** Pointer handlers for the drag area: the handle and the title row. */
  const dragHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      // Mouse users have the close button; dragging is for fingers and pens.
      if (event.pointerType === 'mouse' || (event.target as Element).closest('button')) return;
      drag.current = { active: true, startY: event.clientY, startTime: event.timeStamp };
      event.currentTarget.setPointerCapture(event.pointerId);
      if (ref.current) ref.current.style.transition = 'none';
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (drag.current.active && ref.current) {
        ref.current.style.translate = `0 ${offset(event)}px`;
      }
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const dialog = ref.current;
      if (!drag.current.active || !dialog) return;
      drag.current.active = false;
      const distance = offset(event);
      const velocity = distance / Math.max(1, event.timeStamp - drag.current.startTime);
      dialog.style.transition = 'translate var(--duration-base) var(--ease-out)';
      if (distance > DRAG_CLOSE_DISTANCE || velocity > DRAG_CLOSE_VELOCITY) {
        dialog.style.translate = '0 100%';
        window.setTimeout(requestClose, 150);
      } else {
        dialog.style.translate = '';
      }
    },
    onPointerCancel: () => {
      drag.current.active = false;
      if (ref.current) ref.current.style.translate = '';
    },
  };

  return { ref, requestClose, dragHandlers };
}
