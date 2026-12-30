import { useEffect, useState, type CSSProperties } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { useOpticalSizePin } from '@/hooks/useOpticalSizePin';
import { CLIENTS, HERO, NEXT_CTA, PRIMARY_CTA, PRIVACY_URL } from './lite.config';
import './next/next.css';
import { getAttribution } from './lib/attribution';
import { ctaHref } from './lib/booking';
import { track } from './lib/analytics';
import Heart from './components/Heart';
import Strands, { Sky } from './components/Strands';
import Weave from './components/Weave';
import Lite, { Named } from './components/Lite';
import Scopes from './components/Scopes';
import Sockets from './components/Sockets';
import Evidence from './components/Evidence';
import Mark from './components/Mark';
import ConnectDialog, { type View } from './components/ConnectDialog';

const BASE = import.meta.env.BASE_URL;
const CTA = <span>Get <Lite /></span>;

/** What stands between most people and a tool like this. None of it applies here. */
const REMOVED = ['Cost', 'License', 'Onboarding', 'Sales call'];

const QUESTIONS = [
  { q: 'Is it really free?', a: 'Yes. No payment details and no commercial license. We would rather you judge Wake by using it.' },
  { q: 'Is this the full version of Wake?', a: 'No. Wake Lite carries a portion of the intelligence, enough to see what it does for you. Wake and Wake Pro are the full versions, and those are licensed.' },
  { q: 'Will someone call me?', a: 'No. If you want to talk about Wake later, that starts with you.' },
  { q: 'Does it reach into my organization’s data?', a: 'No. It isn’t connected to your organization’s systems, and Wake doesn’t collect your organization’s data through it. Your AI platform shares the request with Wake Lite when you use it, as it does with any connected tool.' },
  { q: 'Can I remove it?', a: 'Any time, the way you would any other connection in your platform.' },
];

function useSectionViews() {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      track('lite_section_view', { section: e.target.id });
      io.unobserve(e.target);
    }), { rootMargin: '-35% 0px -35% 0px' });
    document.querySelectorAll('.s[id]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** After the hero the button stays in reach, until the closing one is on screen. */
function useSticky() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let a = true, z = false;
    const hero = document.getElementById('top'), end = document.getElementById('get');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.target === hero) a = e.isIntersecting; else z = e.isIntersecting; });
      setShow(!a && !z);
    });
    if (hero) io.observe(hero);
    if (end) io.observe(end);
    return () => io.disconnect();
  }, []);
  return show;
}

// Strand colours: over night, over day, and over Wake purple
const PALE = '158,130,255', DEEP = '91,43,214', WHITE = '255,255,255';
// where dark strands turn light (or back), they pass through this, which shows on both
const TURN = '96,214,255';

export default function LiteApp() {
  const ref = useReveal<HTMLDivElement>();
  useOpticalSizePin();
  useSectionViews();
  const sticky = useSticky();
  const [view, setView] = useState<View | null>(() => (window.location.hash === '#connect' ? 'menu' : null));
  const [ready, setReady] = useState(false);
  const hero = HERO[getAttribution().angle] ?? HERO.test;

  useEffect(() => { track('lite_page_view'); }, []);

  const open = (place: string, to: View = 'menu') => {
    track('lite_connect_open', { place });
    if (to !== 'menu') track('lite_client_select', { client: to, place });
    setView(to);
  };

  return (
    <div className="lt" ref={ref}>
      <div className="sky" aria-hidden="true" />
      <Strands />
      <div className="grain" aria-hidden="true" />

      <header className="top">
        <a href="#top" aria-label="Wake Lite, top of page"><img src={`${BASE}wake-logo.png`} alt="Wake" /></a>
      </header>

      {/* One continuous descent. Each part opens with the thought the last one left. */}
      <main>
        <section className="s night" id="top">
          <Sky at="0" bg="#070710" ink={PALE} />
          <Sky at="78%" bg="#070710" ink={PALE} />
          <Heart tone="night" incoming />
          <div className="hero-heart" data-heart />
          <div className="hero-in">
            <h1 data-flow="veil"><span>{hero.line1}</span> <em>{hero.line2}.</em></h1>
            <p className="lede" data-flow="veil"><Named>{hero.lede}</Named></p>
            <button type="button" className="go" onClick={() => open('hero')}>{CTA}</button>
            <p className="facts" data-flow="veil">No cost. No commercial license. No sales call.</p>
            <ul className="fits" data-flow="veil" aria-label="Connects to">
              {CLIENTS.slice(0, 6).map((c) => <li key={c.id} title={c.name}><Mark client={c} plain /><span className="sr">{c.name}</span></li>)}
              <li className="fits-more">and yours</li>
            </ul>
          </div>
        </section>


        {/* Fallback landing for funnel links to /lite#start (see docs/wake-lite/funnel.md in ace-mvp) */}
        <section className="s dark start-fb" id="start">
          <Sky at="50%" bg="#0c0924" ink={PALE} />
          <div className="start-fb-in">
            <h2>Start here</h2>
            <p>Connect <Lite /> to the AI agent you already use, or take the next step with full Wake.</p>
            <div className="start-fb-ctas">
              <button type="button" className="go" onClick={() => open('start')}>{CTA}</button>
              <a
                className="go go--white"
                href={ctaHref(NEXT_CTA[PRIMARY_CTA].href, window.location.search)}
                onClick={() => track('lite_wake_interest', { place: 'start' })}
                {...(NEXT_CTA[PRIMARY_CTA].external ? { target: '_blank', rel: 'noopener' } : {})}
              >
                {NEXT_CTA[PRIMARY_CTA].label}
              </a>
            </div>
          </div>
        </section>

        {/* what Wake is for */}
        <section className="s dark" id="wake">
          <Sky at="30%" bg="#0c0924" ink={PALE} />
          <Sky at="66%" bg="#171044" ink={PALE} />
          <Sky at="100%" bg="#2b1d73" ink={PALE} />
          <div className="say reveal" data-flow="part">
            <h2>Unlock the full potential of <em>your workforce.</em></h2>
          </div>
          <div className="reveal"><Weave onSwitch={setReady} /></div>
        </section>

        {/* the opportunity: a licensed product, with everything in the way taken out */}
        <section className="s dark" id="removed">
          <Sky at="100%" bg="#4a36a4" ink="196,182,255" />
          <div className="out reveal" data-flow="part">
            <p className="out-lead">Organizations license Wake. <span>We made a way for you to try it free.</span></p>
            <ul>{REMOVED.map((r, i) => <li key={r} style={{ '--i': i } as CSSProperties}><span className="sr">No </span>{r}</li>)}</ul>
          </div>
        </section>

        {/* how: it goes where you already work */}
        <section className="s dawning" id="connect-to">
          <Sky at="24%" bg="#5f49b9" ink="214,204,255" />
          <Sky at="38%" bg="#7862ca" ink={WHITE} />
          <Sky at="47%" bg="#9a86e2" ink={WHITE} />
          <Sky at="50%" bg="#a795e8" ink={TURN} />
          <Sky at="53%" bg="#b3a3ee" ink={DEEP} />
          <Sky at="74%" bg="#d8cefb" ink={DEEP} />
          <Sky at="100%" bg="#ebe5fe" ink={DEEP} />
          <div className="say reveal" data-flow="part">
            <h2>Integrates with the platform you already use.</h2>
            <p className="lede">Pick yours to install <Lite />. It takes a few clicks.</p>
          </div>
          <div className="reveal"><Sockets onPick={(id) => open('sockets', id)} ready={ready} /></div>
        </section>

        <Evidence />

        {/* where it leads */}
        <section className="s" id="scope">
          <Sky at="50%" bg="#f6f4ff" ink={DEEP} />
          <div className="say reveal" data-flow="part">
            <h2><Lite /> is your chance to <em>try Wake.</em></h2>
          </div>
          <Scopes />
        </section>

        <section className="s" id="questions">
          <Sky at="40%" bg="#f1edff" ink={DEEP} />
          <Sky at="96%" bg="#e6defe" ink={DEEP} />
          <div className="faq reveal" data-flow="hold">
            {QUESTIONS.map(({ q, a }) => (
              <details key={q} data-catch><summary>{q}<span aria-hidden /></summary><p><Named>{a}</Named></p></details>
            ))}
          </div>
        </section>

        <section className="s end" id="get">
          <Sky at="9%" bg="#b7a5f3" ink={DEEP} />
          <Sky at="13%" bg="#9d86ed" ink={DEEP} />
          <Sky at="16%" bg="#8f75e9" ink={TURN} />
          <Sky at="19%" bg="#8367e5" ink={WHITE} />
          <Sky at="36%" bg="#5b2bd6" ink={WHITE} />
          <Sky at="62%" bg="#4319b8" ink={WHITE} />
          <Sky at="82%" bg="#240f70" ink={WHITE} />
          <Sky at="100%" bg="#0e0a2c" ink={WHITE} />
          <Heart tone="brand" />
          <div className="end-in">
            <div className="end-heart" data-heart />
            <h2 className="reveal">You be the judge.</h2>
            <p className="facts">No cost. No commercial license. No sales call.</p>
            <button type="button" className="go go--white" onClick={() => open('closing')}>{CTA}</button>
          </div>
        </section>
      </main>

      <footer className="foot">
        <Sky at="100%" bg="#070710" ink={WHITE} />
        <a href="/">Wake</a>
        <a href={PRIVACY_URL}>Privacy</a>
        <span>© {new Date().getFullYear()} Wake LLC</span>
      </footer>

      <div className={`stick${sticky ? ' is-on' : ''}`}>
        <button type="button" className="go" onClick={() => open('sticky')}>{CTA}</button>
      </div>

      <ConnectDialog view={view} onView={setView} onClose={() => setView(null)} />
    </div>
  );
}
