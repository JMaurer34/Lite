/**
 * Funnel events for the Wake Lite page.
 *
 * Every event goes to window.dataLayer (Google Tag Manager reads it directly)
 * and is also sent as a "wake-lite" browser event, so any other tool can listen.
 * Nothing leaves the browser until an analytics tool is added to the page.
 *
 * Rule: never put a person's email, name, question text or answers in an event.
 */
import { getAttribution } from './attribution';

export type LiteEvent =
  | 'lite_page_view'
  | 'lite_section_view'
  | 'lite_switch'
  | 'lite_connect_open'
  | 'lite_client_select'
  | 'lite_client_open'
  | 'lite_address_copy'
  | 'lite_connect_confirm'
  | 'lite_second_answer'
  | 'lite_wake_interest'
  | 'lite_updates_submit'
  | 'lite_updates_error';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: LiteEvent, props: Record<string, string | number | boolean | null> = {}) {
  if (typeof window === 'undefined') return;
  const a = getAttribution();
  const payload = {
    event,
    ...props,
    lite_angle: a.angle,
    lite_source: a.utm_source,
    lite_campaign: a.utm_campaign,
  };
  (window.dataLayer = window.dataLayer || []).push(payload);
  window.dispatchEvent(new CustomEvent('wake-lite', { detail: payload }));
}
