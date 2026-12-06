import { CalendarPlus, CheckCircle2, Copy, Loader2, X } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Picture } from '@/components/ui/Picture';
import { useCopy } from '@/components/ui/use-copy';
import { useModalDialog } from '@/components/ui/use-modal-dialog';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import type { Offer, Showroom } from '@/data/schema';
import { reservationHeldUntil } from '@/features/offers/offer.logic';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';
import type { MessageKey } from '@/i18n/translate';
import { track } from '@/lib/analytics';
import {
  formatDate,
  formatDayMonth,
  formatPrice,
  formatWeekday,
  formatWeekdayName,
  joinParts,
  toDate,
} from '@/lib/format';
import { useNow } from '@/lib/use-now';
import {
  buildVisitIcs,
  createReservationCode,
  NAME_MAX_LENGTH,
  validateReservation,
  visitDayOptions,
  type ReservationError,
  type ReservationField,
  type ReservationInput,
  type ValidReservation,
} from './reservation.logic';
import { reservationService } from './reservation.service';

type ReservationSheetProps = {
  offer: Offer;
  showroom: Showroom;
  /** Where the visitor opened it from, for analytics: card, page or sticky. */
  openedFrom: string;
  onClose: () => void;
};

type Confirmed = ValidReservation & { code: string; createdAt: Date };

/**
 * Hold the price for 7 days: a short form in a bottom sheet (a centred dialog on desktop),
 * then the code and the WhatsApp message that confirms it. Mounted only while open.
 */
export function ReservationSheet({ offer, showroom, openedFrom, onClose }: ReservationSheetProps) {
  const t = useT();
  const locale = useLocale();
  const dialogRef = useModalDialog(true, onClose);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const titleId = useId();
  const title = pickText(offer.title, locale);
  const cover = offer.images[0];

  useEffect(() => {
    track('start_reservation', { offer_id: offer.id, from: openedFrom });
  }, [offer.id, openedFrom]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl bg-surface p-0 text-ink shadow-sheet backdrop:bg-ink/45 open:animate-sheet-in md:inset-0 md:m-auto md:h-fit md:max-w-lg md:rounded-xl md:open:animate-pop"
    >
      <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 md:px-7 md:pt-6">
        <div
          className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line md:hidden"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-xl font-semibold text-primary md:text-2xl">
            {confirmed ? t('reservation.confirmTitle') : t('reservation.title')}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="-me-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-fast hover:bg-primary/5"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-md bg-bg-deep/60 p-3">
          {cover && (
            <Picture
              src={cover.src}
              alt=""
              sizes="64px"
              className="shrink-0"
              imgClassName="h-14 w-16 rounded-sm bg-white object-cover"
            />
          )}
          <div className="min-w-0">
            <p lang={title.lang} className="truncate font-semibold">
              {title.text}
            </p>
            <p className="text-sm text-ink-muted">
              {joinParts(
                [formatPrice(offer.priceNow, locale), textOf(showroom.name, locale)],
                locale,
              )}
            </p>
          </div>
        </div>

        {confirmed ? (
          <Confirmation
            offer={offer}
            showroom={showroom}
            reservation={confirmed}
            onDone={() => dialogRef.current?.close()}
          />
        ) : (
          <ReservationForm offer={offer} onConfirmed={setConfirmed} />
        )}
      </div>
    </dialog>
  );
}

const FIELD_ORDER: ReservationField[] = ['name', 'phone', 'visitDay', 'consent'];

function ReservationForm({
  offer,
  onConfirmed,
}: {
  offer: Offer;
  onConfirmed: (reservation: Confirmed) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();
  const now = useNow();
  const days = visitDayOptions(now);
  const ids = { name: useId(), phone: useId(), visitDay: useId(), consent: useId() };

  const [values, setValues] = useState<ReservationInput>({
    name: '',
    phone: '',
    visitDay: '',
    consent: false,
  });
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // After the first attempt, errors update as the visitor fixes them.
  const result = validateReservation(values, days);
  const errors = attempted && !result.ok ? result.errors : {};
  const set = <K extends ReservationField>(field: K, value: ReservationInput[K]) =>
    setValues((current) => ({ ...current, [field]: value }));

  const errorText = (error: ReservationError | undefined) =>
    error ? t(`reservation.errors.${error}` as MessageKey) : null;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!result.ok) {
      const first = FIELD_ORDER.find((field) => result.errors[field]);
      if (first) document.getElementById(ids[first])?.focus();
      return;
    }
    setSubmitting(true);
    const code = createReservationCode((array) => crypto.getRandomValues(array));
    const createdAt = new Date();
    try {
      await reservationService.submit({
        code,
        offerId: offer.id,
        showroomId: offer.showroomId,
        priceNow: offer.priceNow,
        name: result.value.name,
        phone: result.value.phone.international,
        visitDay: result.value.visitDay,
        createdAt: createdAt.toISOString(),
      });
      track('reservation_done', { offer_id: offer.id, step: 'code' });
      onConfirmed({ ...result.value, code, createdAt });
    } finally {
      setSubmitting(false);
    }
  };

  const describedBy = (field: ReservationField, extra?: string) =>
    [errors[field] ? `${ids[field]}-error` : '', extra ?? ''].filter(Boolean).join(' ') ||
    undefined;

  return (
    <form noValidate onSubmit={onSubmit} className="mt-4">
      <p className="text-sm text-ink-muted">{t('reservation.intro')}</p>

      <div className="mt-5">
        <label htmlFor={ids.name} className="field-label">
          {t('reservation.name')}
        </label>
        <input
          id={ids.name}
          name="name"
          autoComplete="name"
          maxLength={NAME_MAX_LENGTH + 20}
          value={values.name}
          onChange={(event) => set('name', event.target.value)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={describedBy('name')}
          className="field"
        />
        {errors.name && (
          <p id={`${ids.name}-error`} className="field-error">
            {errorText(errors.name)}
          </p>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor={ids.phone} className="field-label">
          {t('reservation.phone')}
        </label>
        <input
          id={ids.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          dir="ltr"
          placeholder={t('reservation.phoneHint')}
          value={values.phone}
          onChange={(event) => set('phone', event.target.value)}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={describedBy('phone')}
          className="field"
        />
        {errors.phone && (
          <p id={`${ids.phone}-error`} className="field-error">
            {errorText(errors.phone)}
          </p>
        )}
      </div>

      <fieldset
        className="mt-4"
        aria-describedby={describedBy('visitDay')}
        aria-invalid={Boolean(errors.visitDay)}
      >
        <legend className="field-label">{t('reservation.visitDay')}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {days.map((day, index) => (
            <label
              key={day}
              className="relative flex min-h-[56px] cursor-pointer flex-col justify-center rounded-md border border-line bg-white px-3 py-2 text-sm transition-colors duration-fast has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-on has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action"
            >
              <input
                id={index === 0 ? ids.visitDay : undefined}
                type="radio"
                name="visitDay"
                value={day}
                checked={values.visitDay === day}
                onChange={() => set('visitDay', day)}
                className="sr-only"
              />
              <span className="font-semibold">{formatWeekdayName(day, locale)}</span>
              <span className="text-xs opacity-80">{formatDayMonth(day, locale)}</span>
            </label>
          ))}
        </div>
        {errors.visitDay && (
          <p id={`${ids.visitDay}-error`} className="field-error">
            {errorText(errors.visitDay)}
          </p>
        )}
      </fieldset>

      <div className="mt-5">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            id={ids.consent}
            type="checkbox"
            name="consent"
            checked={values.consent}
            onChange={(event) => set('consent', event.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={describedBy('consent')}
            className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
          />
          <span>
            {t('reservation.consent')}{' '}
            <a href={href('/privacy')} target="_blank" rel="noopener" className="link">
              {t('reservation.privacyLink')}
            </a>
          </span>
        </label>
        {errors.consent && (
          <p id={`${ids.consent}-error`} className="field-error">
            {errorText(errors.consent)}
          </p>
        )}
      </div>

      <button type="submit" disabled={submitting} className="btn-action mt-6 w-full">
        {submitting && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
        {t('reservation.submit')}
      </button>
    </form>
  );
}

function Confirmation({
  offer,
  showroom,
  reservation,
  onDone,
}: {
  offer: Offer;
  showroom: Showroom;
  reservation: Confirmed;
  onDone: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { copied, copy } = useCopy();
  const { code, createdAt, visitDay, name, phone } = reservation;
  const price = formatPrice(offer.priceNow, locale);
  const showroomName = textOf(showroom.name, locale);
  const visitLabel = formatWeekday(toDate(visitDay), locale);

  const message = t('reservation.message', {
    code,
    title: textOf(offer.title, locale),
    offerId: offer.id,
    showroom: showroomName,
    price,
    name,
    phone: phone.local,
    day: visitLabel,
  });

  const downloadCalendar = () => {
    const ics = buildVisitIcs({
      code,
      day: visitDay,
      title: t('reservation.calendarTitle', { showroom: showroomName, code }),
      details: t('reservation.calendarDetails', { code, price }),
      location: joinParts([showroomName, textOf(showroom.address, locale)], locale),
      createdAt,
    });
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), {
      href: url,
      download: `jarrebha-${code}.ics`,
    });
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="mt-5" role="status">
      <div className="flex flex-col items-center rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-5 text-center">
        <CheckCircle2 className="h-9 w-9 animate-pop text-primary" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-ink-muted">{t('reservation.codeLabel')}</p>
        <p dir="ltr" className="font-display text-4xl font-bold tracking-wider text-primary">
          {code}
        </p>
        <button
          type="button"
          onClick={() => copy(code)}
          className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary transition-colors duration-fast hover:bg-primary/10"
        >
          {copied ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {copied ? t('reservation.codeCopied') : t('reservation.copyCode')}
          </span>
        </button>
      </div>

      <p className="mt-4 text-sm">
        {t('reservation.heldUntil', {
          price,
          date: formatDate(reservationHeldUntil(createdAt), locale),
        })}
      </p>
      <p className="mt-1 text-sm text-ink-muted">{t('reservation.visitOn', { day: visitLabel })}</p>

      <WhatsAppButton
        message={message}
        variant="action"
        className="mt-5 w-full"
        onClick={() => track('reservation_done', { offer_id: offer.id, step: 'whatsapp' })}
      >
        {t('reservation.sendWhatsApp')}
      </WhatsAppButton>

      <ul className="mt-4 space-y-1.5 text-sm text-ink-muted">
        <li>{t('reservation.sayCode')}</li>
        <li>{t('reservation.ifNotHonored')}</li>
      </ul>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={downloadCalendar} className="btn-quiet px-3 text-[15px]">
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          {t('reservation.addToCalendar')}
        </button>
        <button type="button" onClick={onDone} className="btn-primary px-3 text-[15px]">
          {t('reservation.done')}
        </button>
      </div>
    </div>
  );
}
