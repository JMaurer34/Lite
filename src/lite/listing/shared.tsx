import type { ReactNode } from 'react';
import { PRIVACY_URL } from '../lite.config';

const BASE = import.meta.env.BASE_URL;

/** Placeholder support address. Grant fills in the real one before listing. */
export const SUPPORT_PLACEHOLDER = 'support@[GRANT TO CONFIRM]';

export function Confirm({ children }: { children: ReactNode }) {
  return <mark className="lp-confirm">{children}</mark>;
}

export function SupportBlock() {
  return (
    <section className="lp-support" id="support" aria-labelledby="support-h">
      <h2 id="support-h">Support</h2>
      <p>
        Questions or problems with Wake Lite? Write to{' '}
        <Confirm>{SUPPORT_PLACEHOLDER}</Confirm>
      </p>
      <p className="lp-note">Placeholder. Grant fills in the support email before listing.</p>
      <p className="lp-note">Wake Lite is provided by Bliztic LLC.</p>
      <p className="lp-note">
        Include the app you use (for example Claude or ChatGPT), what you asked, and what happened.
        Please do not send account numbers or other private data.
      </p>
    </section>
  );
}

export function ListingHeader({ current }: { current: 'docs' | 'privacy' }) {
  return (
    <header className="lp-top">
      <a className="lp-brand" href="/lite" aria-label="Wake Lite home">
        <img src={`${BASE}wake-logo.png`} alt="Wake" />
        <span className="lp-brand-tag">Lite</span>
      </a>
      <nav className="lp-nav" aria-label="Wake Lite pages">
        <a href="/lite">Home</a>
        <a href="/lite/docs" aria-current={current === 'docs' ? 'page' : undefined}>Docs</a>
        <a href="/lite/privacy" aria-current={current === 'privacy' ? 'page' : undefined}>Privacy</a>
      </nav>
    </header>
  );
}

export function ListingFooter() {
  return (
    <footer className="lp-foot">
      <a href="/lite">Wake Lite</a>
      <a href="/lite/docs">Docs</a>
      <a href="/lite/privacy">Wake Lite privacy (draft)</a>
      <a href={PRIVACY_URL}>Wake privacy</a>
      <span>© {new Date().getFullYear()} Wake LLC</span>
    </footer>
  );
}
