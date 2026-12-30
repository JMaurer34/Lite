import { useEffect, useRef, useState } from 'react';
import { NEXT_CTA, NEXT_FALLBACK_URL, PRIMARY_CTA, PRIVACY_URL, QUALIFY_CTA, SECONDARY_CTA, WALKTHROUGH_CTA } from '../lite.config';
import { ctaHref } from '../lib/booking';
import { NEXT_FAQ, PRO_FEATURES, readNextParams, SIGNAL_COPY, TRUST_LINE } from './params';
import { COUNT_FIELDS, formatStat, minuteWord, readStats, type CountField } from './stats';
import Strands, { Sky } from '../components/Strands';
import Heart from '../components/Heart';
import { useOpticalSizePin } from '@/hooks/useOpticalSizePin';

const PALE = '158,130,255', DEEP = '91,43,214', WHITE = '255,255,255', TURN = '96,214,255';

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
          Wake Lite saved you about <em>{formatStat(s.minutes_saved)} {minuteWord(s.minutes_saved)}</em> (estimated)
        </p>
      )}
      {counts.length > 0 && (
        <dl className="nx-stat-grid">
          {counts.map((k) => (
            <div className="nx-glass nx-stat" key={k} data-stat={k}>
              <dt>{COUNT_FIELDS[k]}</dt>
              <dd>{formatStat(s.counts[k]!)}</dd>
            </div>
          ))}
        </dl>
      )}
      {s.pro_line !== undefined && (
        <div className="nx-glass nx-stat nx-stat-pro" data-testid="stats-pro">
          <p><strong>With Pro:</strong> {s.pro_line}</p>
        </div>
      )}
    </section>
  );
}

export default function NextApp() {
  useOpticalSizePin();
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
      className={main === 'go-wake-pro' ? 'go' : 'go go--white'}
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
      className={main === 'upgrade' ? 'go' : 'go go--white'}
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
      className={main === 'qualify-free-wake-pro' ? 'go nx-qualify-main' : 'go go--white nx-qualify'}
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
      <div className="sky" aria-hidden="true" />
      <Strands />
      <div className="grain" aria-hidden="true" />
      <header className="top">
        <a href="/lite" aria-label="Wake Lite"><img src={`${BASE}wake-logo.png`} alt="Wake" /></a>
      </header>
      <main className="nx-main" data-signal={p.signal}>
        <section className="s night nx-hero">
          <Sky at="0" bg="#070710" ink={PALE} />
          <Sky at="65%" bg="#070710" ink={PALE} />
          <Sky at="100%" bg="#171044" ink={PALE} />
          <Heart tone="night" />
          <div className="hero-heart nx-heart" data-heart aria-hidden="true" />
          <div className="nx-intro">
            <p className="nx-from" data-testid="tool-line" data-flow="veil">
              {p.toolLabel ? <>From Wake Lite: {p.toolLabel}</> : <>From Wake Lite</>}
            </p>
            <h1 data-testid="headline" data-flow="veil">
              <span>{copy.headline.split(' ').slice(0, Math.ceil(copy.headline.split(' ').length / 2)).join(' ')}</span>{' '}
              <em>{copy.headline.split(' ').slice(Math.ceil(copy.headline.split(' ').length / 2)).join(' ')}</em>
            </h1>
            <p className="lede nx-body" data-flow="veil">{copy.body}</p>
          </div>

          <div className="nx-actions">
          {stats && <StatsBlock s={stats} />}

          <div className="nx-ctas" data-cta={p.cta}>
            {main === 'upgrade' ? [upgradeButton, proButton]
              : main === 'qualify-free-wake-pro' ? [qualifyButton, proButton, upgradeButton]
              : [proButton, upgradeButton]}
            {main !== 'qualify-free-wake-pro' && qualifyButton}
          </div>
          {(cta.placeholder || upgrade.placeholder) && (
            <p><span className="nx-ph">Preview: {cta.label} and {upgrade.label} links are temporary.</span></p>
          )}
          <p className="facts nx-trust">{TRUST_LINE}</p>

          {walkthrough && (
            <div className="nx-walk">
              <a
                className="go go--white"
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

          </div>
        </section>

        <section className="s dark nx-section nx-features" aria-labelledby="nx-pro-h">
          <Sky at="15%" bg="#2b1d73" ink={PALE} />
          <Sky at="60%" bg="#2b1d73" ink={PALE} />
          <Sky at="85%" bg="#7862ca" ink={WHITE} />
          <Sky at="100%" bg="#a795e8" ink={TURN} />
          <div className="nx-inner">
            <div className="say" data-flow="part"><h2 id="nx-pro-h">What you get with Wake Pro</h2></div>
            <ul className="nx-pro">
              {PRO_FEATURES.map((f) => <li className="nx-glass" key={f}>{f}</li>)}
            </ul>
          </div>
        </section>

        <section className="s nx-section nx-questions" aria-labelledby="nx-faq-h">
          <Sky at="15%" bg="#f1edff" ink={DEEP} />
          <Sky at="80%" bg="#e6defe" ink={DEEP} />
          <Sky at="100%" bg="#b7a5f3" ink={DEEP} />
          <div className="nx-inner">
            <div className="say" data-flow="part"><h2 id="nx-faq-h">Questions</h2></div>
            <div className="faq nx-faq" data-flow="hold">
              {NEXT_FAQ.map(({ q, a }) => (
                <details key={q} data-catch>
                  <summary>{q}<span aria-hidden="true" /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className="s dark nx-close">
          <Sky at="0" bg="#b7a5f3" ink={DEEP} />
          <Sky at="15%" bg="#8367e5" ink={WHITE} />
          <Sky at="35%" bg="#5b2bd6" ink={WHITE} />
          <Sky at="60%" bg="#240f70" ink={WHITE} />
          <Sky at="100%" bg="#070710" ink={WHITE} />
          <Heart tone="brand" />
          <div className="nx-close-heart" data-heart aria-hidden="true" />
            <div className="nx-end">
            <a className="nx-link" href="/lite#connect" data-testid="connect-link" onClick={() => click('secondary', '/lite#connect')}>
              Connect Wake Lite
            </a>
            {p.signal === 'default' && (
              <a className="nx-link" href={NEXT_FALLBACK_URL}>Back to Wake Lite</a>
            )}
            </div>
        </section>
        </main>
      <footer className="foot nx-foot">
        <Sky at="100%" bg="#070710" ink={WHITE} />
        <a href="/">Wake</a>
        <a href="/lite">Wake Lite</a>
        <a href={PRIVACY_URL}>Privacy</a>
        <span>© {new Date().getFullYear()} Wake LLC</span>
      </footer>
    </div>
  );
}
