/** Business rules shared by the data validation, the UI and the copy. Change them here only. */

/** A reservation holds the price for this many days. */
export const RESERVATION_DAYS = 7;

/** An offer must run at least this long, so buyers have time to visit the showroom. */
export const MIN_OFFER_DAYS = 14;

/** We follow up on a complaint within this many hours. */
export const FOLLOW_UP_HOURS = 48;

/** Largest 3D model we ship; bigger files are too slow on mid-range phones. */
export const MAX_MODEL_BYTES = 5 * 1024 * 1024;

/** How far, in cm, a 3D model may differ from the size an offer states before the build fails. */
export const MODEL_SIZE_TOLERANCE_CM = 2;

/** Spare width per side below which a piece "fits, but tight". */
export const TIGHT_FIT_CM = 10;

/** Number of recent searches kept on the device. */
export const RECENT_SEARCH_LIMIT = 5;

/** Offers that can be compared side by side. */
export const COMPARE_LIMIT = 3;
