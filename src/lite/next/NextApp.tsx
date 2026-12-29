import { useEffect, useRef, useState, type FormEvent } from 'react';
import { NEXT_CTA, NEXT_FALLBACK_URL, PRIMARY_CTA, PRIVACY_URL } from '../lite.config';
import { readNextParams, SIGNAL_COPY } from './params';

const BASE = import.meta.env.BASE_URL;

declare global {
  interface Window { dataLayer?: Record<string, unknown>[] }
}

/* dataLayer events for /lite/next. Never put form values (name, email, notes) in an event. */
function push(payload: Record<string, unknown>) {
  (window.dataLayer = window.dataLayer || []).push(payload);
}

/* PLACEHOLDER FORM: the walkthrough form stores nothing and sends nothing. */
function WalkthroughForm({ onSubmit }: { onSubmit: () => void }) {
  const [done, setDone] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
    setDone(true);
  };
  if (done) {
    return (
      <div className="nx-form nx-thanks" role="status" data-testid="walkthrough-thanks">
        <h2>Thanks, this is a preview form and nothing was sent.</h2>
        <p className="nx-ph">Placeholder form</p>
      </div>
    );
  }
  return (
    <form className="nx-form" onSubmit={submit} data-placeholder="walkthrough-form" aria-labelledby="nx-form-h">
      <div className="nx-form-top">
        <h2 id="nx-form-h">Walkthrough request</h2>
        <span className="nx-ph">Placeholder. Nothing is sent.</span>
      </div>
      <label>Name<input name="name" type="text" autoComplete="name" /></label>
      <label>Work email<input name="email" type="email" inputMode="email" autoComplete="email" /></label>
      <label>Company<input name="company" type="text" autoComplete="organization" /></label>
      <label>Number of locations<input name="locations" type="number" inputMode="numeric" min={1} /></label>
      <label>Note<textarea name="note" rows={3} /></label>
      <button type="submit" className="go">Request walkthrough</button>
    </form>
  );
}

export default function NextApp() {
  const [p] = useState(() => readNextParams(window.location.search));
  const copy = SIGNAL_COPY[p.signal];
  const cta = NEXT_CTA[PRIMARY_CTA];
  const viewed = useRef(false);

  const common = () => ({
    signal: p.signal,
    signal_raw: p.signalRaw,
    tool: p.tool,
    stage: p.stage,
    ref: p.ref,
    ...p.utm,
  });

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    push({ event: 'lite_next_view', ...common(), cta_mode: PRIMARY_CTA });
    document.title = copy.headline + ' | Wake';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const click = (which: 'primary' | 'secondary', href: string) =>
    push({ event: 'lite_next_cta_click', ...common(), cta: which, cta_mode: PRIMARY_CTA, href });

  const walkthrough = p.signal === 'walkthrough';

  return (
    <div className="lt nx">
      <div className="nx-bg" aria-hidden="true" />
      <header className="top">
        <a href="/lite" aria-label="Wake Lite"><img src={`${BASE}wake-logo.png`} alt="Wake" /></a>
      </header>
      <main className="nx-main">
        <div className="nx-card" data-signal={p.signal}>
          <p className="nx-from" data-testid="tool-line">
            {p.toolLabel ? <>From Wake Lite: {p.toolLabel}</> : <>From Wake Lite</>}
          </p>
          <h1 data-testid="headline">{copy.headline}</h1>
          <p className="nx-body">{copy.body}</p>

          {walkthrough && (
            <WalkthroughForm onSubmit={() => push({ event: 'lite_next_walkthrough_submit', ...common(), placeholder: true })} />
          )}

          <div className="nx-ctas">
            <a
              className={walkthrough ? 'go go--ghost' : 'go'}
              href={cta.href}
              data-testid="primary-cta"
              data-cta-mode={PRIMARY_CTA}
              onClick={() => click('primary', cta.href)}
              {...(cta.external ? { target: '_blank', rel: 'noopener' } : {})}
            >
              {cta.label}
            </a>
            <a className="nx-link" href="/lite#connect" data-testid="connect-link" onClick={() => click('secondary', '/lite#connect')}>
              Connect Wake Lite
            </a>
          </div>
          {cta.placeholder && <p className="nx-ph">Placeholder link. Trial signup is not set up yet.</p>}
          {p.signal === 'default' && (
            <p className="nx-small"><a href={NEXT_FALLBACK_URL}>Back to Wake Lite</a></p>
          )}
        </div>
      </main>
      <footer className="foot">
        <a href="/">Wake</a>
        <a href="/lite">Wake Lite</a>
        <a href={PRIVACY_URL}>Privacy</a>
        <span>© {new Date().getFullYear()} Wake LLC</span>
      </footer>
    </div>
  );
}
