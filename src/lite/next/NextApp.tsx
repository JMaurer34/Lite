import { useEffect, useRef, useState } from 'react';
import { NEXT_CTA, NEXT_FALLBACK_URL, PRIMARY_CTA, PRIVACY_URL, QUALIFY_CTA, SECONDARY_CTA, WALKTHROUGH_CTA } from '../lite.config';
import { ctaHref } from '../lib/booking';
import { NEXT_FAQ, PRO_FEATURES, readNextParams, SIGNAL_COPY, TRUST_LINE } from './params';
import { COUNT_FIELDS, formatStat, minuteWord, readStats, type CountField } from './stats';

const BASE = import.meta.env.BASE_URL;

declare global {
  interface Window { dataLayer?: Record<string, unknown>[] }
}

/* dataLayer events for /lite/next. Never put personal data in an event. */
function push(payload: Record<string, unknown>) {
  (window.dataLayer = window.dataLayer || []).push(payload);
}

function StatsBlock({ s }: { s: NonNullable<ReturnType<typeof readStats>> }) {
  const counts = (Object.keys(COUNT_FIELDS) as CountField[]).filter((k) => s.counts[k] !== undefined);
  return (
    <section className="nx-stats" aria-label="Your Wake Lite usage" data-testid="stats">
      {s.minutes_saved !== undefined && (
        <p className="nx-saved" data-testid="stats-saved">
          Wake Lite saved you about <strong>{formatStat(s.minutes_saved)} {minuteWord(s.minutes_saved)}</strong> (estimated)
        </p>
      )}
      {counts.length > 0 && (
        <dl className="nx-stat-grid">
          {counts.map((k) => (
            <div className="nx-stat" key={k} data-stat={k}>
              <dt>{COUNT_FIELDS[k]}</dt>
              <dd>{formatStat(s.counts[k]!)}</dd>
            </div>
          ))}
        </dl>
      )}
      {(s.pro_minutes_saved !== undefined || s.pro_line !== undefined) && (
        <div className="nx-stat nx-stat-pro" data-testid="stats-pro">
          {s.pro_minutes_saved !== undefined && (
            <p><strong>With Pro:</strong> could have saved about {formatStat(s.pro_minutes_saved)} {minuteWord(s.pro_minutes_saved)} (estimated).</p>
          )}
          {s.pro_line !== undefined && (
            <p><strong>With Pro:</strong> {s.pro_line}{/\d/.test(s.pro_line) && !/estimated/i.test(s.pro_line) ? ' (estimated)' : ''}</p>
          )}
        </div>
      )}
    </section>
  );
}

export default function NextApp() {
  const [p] = useState(() => readNextParams(window.location.search));
  const [stats] = useState(() => readStats(window.location.search));
  const [search] = useState(() => window.location.search);
  const copy = SIGNAL_COPY[p.signal];
  const cta = { ...NEXT_CTA[PRIMARY_CTA], href: ctaHref(NEXT_CTA[PRIMARY_CTA].href, search) };
  const upgrade = { ...NEXT_CTA[SECONDARY_CTA], href: ctaHref(NEXT_CTA[SECONDARY_CTA].href, search) };
  const qualifyHref = ctaHref(QUALIFY_CTA.href, search);
  const walkHref = ctaHref(WALKTHROUGH_CTA.href, search);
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
    push({ event: 'lite_next_view', ...common(), cta_mode: PRIMARY_CTA, stats_present: stats !== null });
    if (stats) {
      push({
        event: 'lite_next_stats_view',
        ...common(),
        stat_keys: stats.keys,
        ...(stats.minutes_saved !== undefined ? { minutes_saved: stats.minutes_saved } : {}),
      });
    }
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
    <a
      key="qualify"
      className={main === 'qualify-free-wake-pro' ? 'go nx-qualify-main' : 'nx-link nx-qualify'}
      href={qualifyHref}
      data-testid="qualify-open"
      data-main={main === 'qualify-free-wake-pro' ? 'true' : 'false'}
      onClick={() => {
        click(main === 'qualify-free-wake-pro' ? 'primary' : 'secondary', qualifyHref);
        push({ event: 'lite_next_qualify_open', ...common(), href: qualifyHref });
      }}
      {...(QUALIFY_CTA.external ? { target: '_blank', rel: 'noopener' } : {})}
    >
      {QUALIFY_CTA.label}
    </a>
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

          {stats && <StatsBlock s={stats} />}

          <div className="nx-ctas" data-cta={p.cta}>
            {main === 'upgrade' ? [upgradeButton, proButton]
              : main === 'qualify-free-wake-pro' ? [qualifyButton, proButton, upgradeButton]
              : [proButton, upgradeButton]}
          </div>
          {main !== 'qualify-free-wake-pro' && qualifyButton}
          {(cta.placeholder || upgrade.placeholder) && (
            <p><span className="nx-ph">Preview: {cta.label} and {upgrade.label} links are temporary.</span></p>
          )}
          <p className="nx-trust">{TRUST_LINE}</p>

          {walkthrough && (
            <div className="nx-more">
              <a
                className="go go--ghost"
                href={walkHref}
                data-testid="walkthrough-booking"
                onClick={() => {
                  click('secondary', walkHref);
                  push({ event: 'lite_next_walkthrough_click', ...common(), href: walkHref });
                }}
                {...(WALKTHROUGH_CTA.external ? { target: '_blank', rel: 'noopener' } : {})}
              >
                {WALKTHROUGH_CTA.label}
              </a>
            </div>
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
