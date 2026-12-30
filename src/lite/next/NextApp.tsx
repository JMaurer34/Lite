import { useEffect, useRef, useState, type FormEvent } from 'react';
import { NEXT_CTA, NEXT_FALLBACK_URL, PRIMARY_CTA, PRIVACY_URL, QUALIFY_CTA, SECONDARY_CTA } from '../lite.config';
import { NEXT_FAQ, PRO_FEATURES, readNextParams, SIGNAL_COPY, TRUST_LINE } from './params';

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

/* PLACEHOLDER FORM: the qualify form stores nothing and sends nothing. */
function QualifyForm({ onSubmit }: { onSubmit: () => void }) {
  const [done, setDone] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
    setDone(true);
  };
  if (done) {
    return (
      <div className="nx-form nx-thanks" role="status" data-testid="qualify-thanks" tabIndex={-1}>
        <h2>Thanks, this is a preview form and nothing was sent.</h2>
        <p className="nx-ph">Placeholder form</p>
      </div>
    );
  }
  return (
    <form className="nx-form" onSubmit={submit} data-placeholder="qualify-form" data-testid="qualify-form" aria-labelledby="nx-qualify-h">
      <div className="nx-form-top">
        <h2 id="nx-qualify-h">Free Wake Pro upgrade</h2>
        <span className="nx-ph">Placeholder. Nothing is sent or saved.</span>
      </div>
      <label>Work email<input name="email" type="email" inputMode="email" autoComplete="off" /></label>
      <label>Company<input name="company" type="text" autoComplete="off" /></label>
      <label>Number of locations<input name="locations" type="number" inputMode="numeric" min={1} /></label>
      <label>What do you use Wake Lite for?<textarea name="usage" rows={3} /></label>
      <button type="submit" className="go">Submit</button>
    </form>
  );
}

export default function NextApp() {
  const [p] = useState(() => readNextParams(window.location.search));
  const copy = SIGNAL_COPY[p.signal];
  const cta = NEXT_CTA[PRIMARY_CTA];
  const upgrade = NEXT_CTA[SECONDARY_CTA];
  const [qualifyOpen, setQualifyOpen] = useState(() => p.cta === 'qualify-free-wake-pro');
  const main: 'go-wake-pro' | 'upgrade' | 'qualify-free-wake-pro' = p.cta === 'default' ? 'go-wake-pro' : p.cta;
  const viewed = useRef(false);

  const common = () => ({
    signal: p.signal,
    signal_raw: p.signalRaw,
    tool: p.tool,
    stage: p.stage,
    ref: p.ref,
    ...p.utm,
    cta: p.cta,
  });

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    push({ event: 'lite_next_view', ...common(), cta_mode: PRIMARY_CTA });
    if (p.cta === 'qualify-free-wake-pro') push({ event: 'lite_next_qualify_open', ...common(), auto: true });
    document.title = copy.headline + ' | Wake';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const click = (which: 'primary' | 'secondary', href: string) =>
    push({ event: 'lite_next_cta_click', ...common(), cta_position: which, cta_mode: PRIMARY_CTA, href });

  const walkthrough = p.signal === 'walkthrough';

  const proButton = (
    <a
      key="pro"
      className={main === 'go-wake-pro' ? 'go' : 'go go--ghost'}
      href={cta.href}
      data-testid="primary-cta"
      data-cta-mode={PRIMARY_CTA}
      data-main={main === 'go-wake-pro' ? 'true' : 'false'}
      data-placeholder={cta.placeholder ? 'true' : undefined}
      onClick={(e) => {
        click(main === 'go-wake-pro' ? 'primary' : 'secondary', cta.href);
        push({ event: 'lite_next_pro_click', ...common(), cta_mode: PRIMARY_CTA, href: cta.href });
        if (cta.href.startsWith('#')) e.preventDefault();
      }}
      {...(cta.external ? { target: '_blank', rel: 'noopener' } : {})}
    >
      {cta.label}
    </a>
  );

  const upgradeButton = (
    <a
      key="upgrade"
      className={main === 'upgrade' ? 'go' : 'go go--ghost'}
      href={upgrade.href}
      data-testid="upgrade-cta"
      data-main={main === 'upgrade' ? 'true' : 'false'}
      data-placeholder={upgrade.placeholder ? 'true' : undefined}
      onClick={(e) => {
        click(main === 'upgrade' ? 'primary' : 'secondary', upgrade.href);
        push({ event: 'lite_next_upgrade_click', ...common(), href: upgrade.href });
        if (upgrade.href.startsWith('#')) e.preventDefault();
      }}
      {...(upgrade.external ? { target: '_blank', rel: 'noopener' } : {})}
    >
      {upgrade.label}
    </a>
  );

  const qualifyButton = (
    <button
      key="qualify"
      type="button"
      className={main === 'qualify-free-wake-pro' ? 'go nx-qualify-main' : 'nx-link nx-qualify'}
      data-testid="qualify-open"
      data-main={main === 'qualify-free-wake-pro' ? 'true' : 'false'}
      aria-expanded={qualifyOpen}
      aria-controls="nx-qualify"
      onClick={() => {
        if (!qualifyOpen) push({ event: 'lite_next_qualify_open', ...common() });
        setQualifyOpen(!qualifyOpen);
      }}
    >
      {QUALIFY_CTA.label}
    </button>
  );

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

          <div className="nx-ctas" data-cta={p.cta}>
            {main === 'upgrade' ? [upgradeButton, proButton]
              : main === 'qualify-free-wake-pro' ? [qualifyButton, proButton, upgradeButton]
              : [proButton, upgradeButton]}
          </div>
          {main !== 'qualify-free-wake-pro' && qualifyButton}
          {(cta.placeholder || upgrade.placeholder) && (
            <p><span className="nx-ph">Preview: {cta.label} and {upgrade.label} links are temporary.</span></p>
          )}
          <div id="nx-qualify">
            {qualifyOpen && (
              <QualifyForm onSubmit={() => push({ event: 'lite_next_qualify_submit', ...common(), placeholder: true })} />
            )}
          </div>
          <p className="nx-trust">{TRUST_LINE}</p>

          {walkthrough && (
            <WalkthroughForm onSubmit={() => push({ event: 'lite_next_walkthrough_submit', ...common(), placeholder: true })} />
          )}

          <section className="nx-more" aria-labelledby="nx-pro-h">
            <h2 id="nx-pro-h">What you get with Wake Pro</h2>
            <ul className="nx-pro">
              {PRO_FEATURES.map((f) => <li key={f}>{f}</li>)}
            </ul>
          </section>

          <section className="nx-more" aria-labelledby="nx-faq-h">
            <h2 id="nx-faq-h">Questions</h2>
            <div className="nx-faq">
              {NEXT_FAQ.map(({ q, a }) => (
                <details key={q}>
                  <summary>{q}<span aria-hidden="true" /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <div className="nx-end">
            <a className="nx-link" href="/lite#connect" data-testid="connect-link" onClick={() => click('secondary', '/lite#connect')}>
              Connect Wake Lite
            </a>
            {p.signal === 'default' && (
              <a className="nx-link" href={NEXT_FALLBACK_URL}>Back to Wake Lite</a>
            )}
          </div>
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
