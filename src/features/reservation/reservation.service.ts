/** What the site records when a visitor holds a price. */
export type Reservation = {
  code: string;
  offerId: string;
  showroomId: string;
  priceNow: number;
  name: string;
  /** International format, digits only: 962791234567. */
  phone: string;
  /** The planned visit, `YYYY-MM-DD` in Amman. */
  visitDay: string;
  createdAt: string;
};

export interface ReservationService {
  submit(reservation: Reservation): Promise<void>;
}

/**
 * For the pilot there is no backend: the WhatsApp message the visitor sends us is the record,
 * and nothing is stored or sent from the browser.
 *
 * TODO(backend): replace with a service that inserts into a Supabase `reservations` table
 * (row-level security: insert only, no reads from the browser) and keep this interface.
 */
export const reservationService: ReservationService = {
  async submit() {},
};
