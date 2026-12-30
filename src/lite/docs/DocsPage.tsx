import { ADDRESS, CLIENTS, MCP_NAME, MCP_URL } from '../lite.config';
import { GUIDES } from '../components/StepGuide';
import { ListingFooter, ListingHeader, SupportBlock } from '../listing/shared';


/** Plain-words description of each tool the live server lists (tools/list, 30 December 2026). */
const TOOLS: { name: string; title: string; text: string }[] = [
  { name: 'triage_pasted_notes', title: 'Triage pasted weekly notes', text: 'Paste your weekly ops notes. It ranks the top 3 problems found in that text, using simple rules. It does not add events that are not in your notes.' },
  { name: 'check_cash_flow_csv', title: 'Check cash flow CSV', text: 'Paste cash CSV text with date and amount columns. It returns money in, money out, net, and runway-style flags. The math runs on the server.' },
  { name: 'compare_locations', title: 'Compare locations', text: 'Paste two or more locations as JSON or CSV with a location column. It compares them and ranks the outliers against the median.' },
  { name: 'get_kpi_benchmarks', title: 'KPI benchmarks', text: 'Ask for benchmark ranges by practice type and KPI. It returns illustrative placeholder ranges only, not real Wake data.' },
  { name: 'what_wake_would_flag', title: 'What Wake would flag', text: 'See example alert types that full Wake can raise, such as vendor spend, duplicates, concentration, and runway. These are examples, not live findings.' },
  { name: 'search', title: 'Search help', text: 'Search the placeholder help, benchmark notes, and tool docs bundled with Wake Lite. It does not search your data. It is there so ChatGPT deep research can use the connector.' },
  { name: 'fetch', title: 'Fetch a help document', text: 'Get the full text of a document that search returned. Placeholder content only.' },
];

const PROMPTS = [
  'Here is what happened this week: [paste your notes]. What deserves my attention first, and why?',
  'Here is my cash CSV: [paste CSV with date and amount columns]. What came in, what went out, and are there any runway flags?',
  'Compare these locations: [paste location metrics]. Which ones stand out from the median, and why?',
];

const claude = CLIENTS.find((c) => c.id === 'claude')!;
const claudeHref = ADDRESS ? claude.href(ADDRESS) : '/lite#connect';

/** Steps come from the step guide used on /lite, falling back to the connect menu steps. */
function stepsFor(id: string, fallback: string[]) {
  return GUIDES[id]?.steps.map((s) => s.text) ?? fallback;
}

export default function DocsPage() {
  const others = CLIENTS.filter((c) => c.id !== 'claude');
  return (
    <div className="lp">
      <ListingHeader current="docs" />
      <main className="lp-main">
        <p className="lp-kicker">Wake Lite docs</p>
        <h1>Wake Lite, in plain words</h1>
        <p className="lp-lede">
          Wake Lite is a free, read-only connector that brings a portion of Wake's commercial intelligence into the AI app you already use.
          You add it once, then ask your app questions in normal language.
        </p>

        <nav className="lp-toc" aria-label="On this page">
          <a href="#what">What it does</a>
          <a href="#tools">Tools</a>
          <a href="#connect">Connect</a>
          <a href="#limit">Daily limit</a>
          <a href="#fixes">Troubleshooting</a>
          <a href="#prompts">Example prompts</a>
          <a href="#support">Support</a>
        </nav>

        <section id="what">
          <h2>What Wake Lite does</h2>
          <ul>
            <li>Works inside Claude, ChatGPT, and other apps that support remote MCP servers.</li>
            <li>Works on what you paste: weekly notes, cash CSV text, or location metrics.</li>
            <li>Needs no Wake account and no sign-in.</li>
            <li>Is not connected to your organization's systems.</li>
            <li>Is a first look at Wake. Wake and Wake Pro are the full versions, and those are licensed.</li>
          </ul>
          <p>Connector address: <code className="lp-code">{MCP_URL}</code></p>
        </section>

        <section id="tools">
          <h2>Tools</h2>
          <p>Your AI app picks the tool that fits your question. You do not need to name it.</p>
          <ul className="lp-tools">
            {TOOLS.map((t) => (
              <li key={t.name}>
                <h3>{t.title}</h3>
                <code className="lp-tool-name">{t.name}</code>
                <p>{t.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="connect">
          <h2>How to connect</h2>
          <div className="lp-client lp-client--claude">
            <h3>Claude</h3>
            <p>Claude can fill in the address for you.</p>
            <a className="lp-btn" href={claudeHref} target="_blank" rel="noopener noreferrer">Add {MCP_NAME} to Claude</a>
            <ol>{claude.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            {claude.note && <p className="lp-note">{claude.note}</p>}
          </div>
          <p>For every other app, add a custom connector and paste this address: <code className="lp-code">{MCP_URL}</code></p>
          <div className="lp-clients">
            {others.map((c) => {
              const href = c.href(ADDRESS);
              return (
                <div className="lp-client" key={c.id}>
                  <h3>{c.name}</h3>
                  <ol>{stepsFor(c.id, c.steps).map((s) => <li key={s}>{s}</li>)}</ol>
                  {c.note && <p className="lp-note">{c.note}</p>}
                  {href && <a href={href} target="_blank" rel="noopener noreferrer">Open {c.name}</a>}
                </div>
              );
            })}
            <div className="lp-client">
              <h3>Another agent</h3>
              <ol>{GUIDES.other.steps.map((s) => <li key={s.text}>{s.text}</li>)}</ol>
            </div>
          </div>
          <p className="lp-note">Prefer a guided setup? Open the <a href="/lite#connect">connect menu on the Wake Lite page</a>.</p>
        </section>

        <section id="limit">
          <h2>Daily limit</h2>
          <ul>
            <li>Wake Lite allows 20 tool calls per day per caller.</li>
            <li>The day is a UTC calendar day. It resets at midnight UTC.</li>
            <li>Only tool calls count. Connecting and listing the tools do not.</li>
            <li>After 20, more tool calls are refused until the next UTC day.</li>
            <li>The count is kept in server memory, so it can reset when the server restarts.</li>
          </ul>
        </section>

        <section id="fixes">
          <h2>Troubleshooting</h2>
          <dl className="lp-faq">
            <dt>The app cannot connect.</dt>
            <dd>Check the address is exactly <code className="lp-code">{MCP_URL}</code>. If the app asks, choose Streamable HTTP and no authentication.</dd>
            <dt>I do not see the option to add a custom connector.</dt>
            <dd>Some plans and workspaces only let an admin add one. Ask your admin, or try another app from the list above.</dd>
            <dt>It says I reached the daily limit.</dt>
            <dd>You have used 20 tool calls for this UTC day. Try again after midnight UTC.</dd>
            <dt>My pasted text was rejected.</dt>
            <dd>Pasted text must be under 200 KiB per request. Paste a smaller part and try again.</dd>
            <dt>The answer looks thin or off.</dt>
            <dd>Give it the details you would give a new colleague. Benchmarks and "what Wake would flag" results are illustrative examples, not your own data.</dd>
          </dl>
        </section>

        <section id="prompts">
          <h2>Example prompts</h2>
          <ol className="lp-prompts">
            {PROMPTS.map((p) => <li key={p}><q>{p}</q></li>)}
          </ol>
        </section>

        <SupportBlock />

        <p className="lp-note lp-legal-links">
          <a href="/lite/privacy">Wake Lite privacy and terms (draft)</a>
        </p>
      </main>
      <ListingFooter />
    </div>
  );
}
