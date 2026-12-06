import { describe, expect, it } from 'vitest';
import {
  ammanDay,
  buildVisitIcs,
  createReservationCode,
  parseJordanMobile,
  validateReservation,
  visitDayOptions,
} from './reservation.logic';
import { normalizeDigits } from '@/lib/digits';

describe('parseJordanMobile', () => {
  it.each([
    '0791234567',
    '791234567',
    '+962791234567',
    '00962791234567',
    '962791234567',
    '079 123 4567',
    '079-123-4567',
    '٠٧٩١٢٣٤٥٦٧',
  ])('accepts %s', (input) => {
    expect(parseJordanMobile(input)).toEqual({
      local: '0791234567',
      international: '962791234567',
    });
  });

  it.each(['0761234567', '079123456', '07912345678', '065123456', '', 'abc', '+963791234567'])(
    'rejects %s',
    (input) => {
      expect(parseJordanMobile(input)).toBeNull();
    },
  );

  it('accepts all three networks', () => {
    expect(parseJordanMobile('0771234567')?.local).toBe('0771234567');
    expect(parseJordanMobile('0781234567')?.local).toBe('0781234567');
  });
});

describe('normalizeDigits', () => {
  it('turns Arabic-Indic and Persian digits into 0-9', () => {
    expect(normalizeDigits('٠١٢٣٤٥٦٧٨٩ ۰۱۲')).toBe('0123456789 012');
  });
});

describe('createReservationCode', () => {
  it('makes a J- code with four digits', () => {
    expect(createReservationCode((a) => a.fill(0))).toBe('J-1000');
    expect(createReservationCode((a) => a.fill(65535))).toMatch(/^J-\d{4}$/);
  });
});

describe('visit days', () => {
  it('uses the Amman calendar day, not UTC', () => {
    // 22:30 UTC on 6 Dec is 01:30 on 7 Dec in Amman.
    expect(ammanDay(new Date('2026-12-06T22:30:00Z'))).toBe('2026-12-07');
  });

  it('offers today and the next six days', () => {
    const days = visitDayOptions(new Date('2026-12-06T09:00:00Z'));
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-12-06');
    expect(days[6]).toBe('2026-12-12');
  });
});

describe('validateReservation', () => {
  const days = ['2026-12-06', '2026-12-07'];
  const valid = {
    name: '  سارة   أحمد ',
    phone: '0791234567',
    visitDay: '2026-12-07',
    consent: true,
  };

  it('returns the cleaned values', () => {
    const result = validateReservation(valid, days);
    expect(result).toEqual({
      ok: true,
      value: {
        name: 'سارة أحمد',
        phone: { local: '0791234567', international: '962791234567' },
        visitDay: '2026-12-07',
      },
    });
  });

  it('reports every problem at once', () => {
    const result = validateReservation(
      { name: ' ', phone: '123', visitDay: '', consent: false },
      days,
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        name: 'nameRequired',
        phone: 'phoneInvalid',
        visitDay: 'visitDayRequired',
        consent: 'consentRequired',
      },
    });
  });

  it('rejects a visit day outside the offered days', () => {
    const result = validateReservation({ ...valid, visitDay: '2027-01-01' }, days);
    expect(result.ok).toBe(false);
  });

  it('rejects a name over 60 characters', () => {
    const result = validateReservation({ ...valid, name: 'ا'.repeat(61) }, days);
    expect(result).toMatchObject({ ok: false, errors: { name: 'nameTooLong' } });
  });
});

describe('buildVisitIcs', () => {
  it('writes an all-day event on the visit day with escaped text', () => {
    const ics = buildVisitIcs({
      code: 'J-1234',
      day: '2026-12-31',
      title: 'زيارة بيت الريم, كود J-1234',
      details: 'قول الكود; السعر 249',
      location: 'خلدا، عمّان',
      createdAt: new Date('2026-12-06T09:00:00.000Z'),
    });
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231');
    expect(ics).toContain('DTEND;VALUE=DATE:20270101');
    expect(ics).toContain('DTSTAMP:20261206T090000Z');
    expect(ics).toContain('SUMMARY:زيارة بيت الريم\\, كود J-1234');
    expect(ics).toContain('DESCRIPTION:قول الكود\\; السعر 249');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});
