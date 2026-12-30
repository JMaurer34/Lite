import { BOOKING_URL } from '../lite.config';

const FORWARDED = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref', 'cta', 'signal', 'tool'];

/** Booking link with only the attribution params present on the current page. Never reads stats or personal data. */
export function bookingHref(search: string): string {
  const url = new URL(BOOKING_URL);
  const incoming = new URLSearchParams(search);
  for (const k of FORWARDED) {
    const v = incoming.get(k);
    if (v !== null && v !== '') url.searchParams.set(k, v.slice(0, 120));
  }
  return url.toString();
}

/** Swaps a configured CTA href for the booking link with attribution, when that CTA points at booking. */
export function ctaHref(href: string, search: string): string {
  return href === BOOKING_URL ? bookingHref(search) : href;
}
