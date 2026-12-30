import type { ReactNode } from 'react';
import { MCP_URL, PRIVACY_URL } from '../lite.config';
import { Confirm, ListingFooter, ListingHeader, SupportBlock, SUPPORT_PLACEHOLDER } from '../listing/shared';

function C({ children }: { children: ReactNode }) {
  return <Confirm>[GRANT TO CONFIRM: {children}]</Confirm>;
}

export default function PrivacyPage() {
  return (
    <div className="lp">
      <div className="lp-draft" role="note">Draft. Not final. Pending review.</div>
      <ListingHeader current="privacy" />
      <main className="lp-main lp-legal">
        <p className="lp-kicker">Wake Lite</p>
        <h1>Privacy and terms</h1>
        <p className="lp-lede">
          This draft covers Wake Lite, the free connector at <code className="lp-code">{MCP_URL}</code>.
          It is not legal advice and it is not published policy. Items marked <Confirm>[GRANT TO CONFIRM]</Confirm> are open.
        </p>
        <p>
          For the main Wake site policy, see <a href={PRIVACY_URL}>wakepe.com/privacy</a>.
        </p>

        <h2 id="privacy">Privacy notice</h2>

        <h3>What Wake Lite is</h3>
        <p>
          Wake Lite is a read-only remote MCP server. You do not create a Wake account, sign in, or connect your organization's systems to use it.
          Tools run rule-based logic on text you paste, or return static placeholder help and benchmark text bundled with the connector.
        </p>
        <p>Wake Lite is separate from full Wake. Full Wake uses sign-in and connected books.</p>

        <h3>Who provides Wake Lite</h3>
        <p>
          The product name is Wake Lite. The operator named in the server code is Bliztic LLC. Operator of full Wake: <C>entity in #193</C>
        </p>
        <p><C>legal entity mailing address and privacy contact email.</C></p>

        <h3>What you send</h3>
        <p>Depending on which tool your AI app uses, Wake Lite may receive:</p>
        <ul>
          <li>Pasted weekly ops notes (<code>triage_pasted_notes</code>).</li>
          <li>Pasted cash CSV text with date and amount columns (<code>check_cash_flow_csv</code>).</li>
          <li>Location metrics as JSON or CSV (<code>compare_locations</code>).</li>
          <li>Search queries over static help text (<code>search</code> and <code>fetch</code>).</li>
          <li>Benchmark choices such as practice type and KPI name (<code>get_kpi_benchmarks</code>).</li>
        </ul>
        <p>Your AI app sends this to Wake Lite over HTTPS when it uses the connector.</p>

        <h3>What Wake Lite does with your content</h3>
        <ul>
          <li>The application code does not write pasted notes, CSV, location data, or tool inputs to a database or disk.</li>
          <li>Processing happens in memory for one request, and the result goes back to your AI app.</li>
          <li>Wake Lite tools do not call an AI model. Weekly triage uses rule-based scoring.</li>
          <li>Pasted text over 200 KiB per request is rejected.</li>
          <li>Benchmarks and "what Wake would flag" results are illustrative placeholders, and the tool output says so.</li>
        </ul>

        <h3>Identifiers, rate limits, and logging</h3>
        <ul>
          <li>The free limit is 20 tool calls per UTC calendar day per caller.</li>
          <li>Only tool calls count. Connecting and listing tools do not.</li>
          <li>Callers are told apart by a salted hash of the network address. The application does not keep the raw address for this count.</li>
          <li>The count is kept in server memory. It is not permanent and can reset when the server restarts.</li>
          <li>The application code does not log request bodies for this check.</li>
        </ul>
        <p>
          <C>whether Vercel (or any host) access logs, APM, or error reporting retain full HTTP request bodies, URLs, or client IPs outside this application code, and for how long.</C>
        </p>

        <h3>Cookies and browser storage</h3>
        <p>Wake Lite connector responses are JSON over HTTP. The Wake Lite tool code does not set cookies.</p>

        <h3>Third parties and subprocessors</h3>
        <p>
          Wake Lite application code calls no third-party APIs to run its tools. Your AI app, such as Claude or ChatGPT, sends requests to Wake Lite under that provider's own terms.
        </p>
        <p>
          <C>complete subprocessor list for Wake Lite hosting, DNS (mcp.wakepe.com), TLS, logging, and analytics; data locations; and DPA terms.</C>
        </p>

        <h3>Retention</h3>
        <p>The application code does not store pasted content, so it sets no retention period for it. In-memory counts disappear when the server instance stops.</p>
        <p><C>retention for platform logs, funnel stdout logs, and any future durable rate-limit store.</C></p>

        <h3>Children</h3>
        <p>Wake Lite is aimed at business operators. <C>any children’s privacy statement for the connector listing.</C></p>

        <h3>Your choices</h3>
        <ul>
          <li>Do not paste secrets, full account numbers, or personal data you do not want to send through your AI app to Wake Lite.</li>
          <li>Stop using the connector by removing it in your AI app's settings.</li>
        </ul>

        <h3>Changes and contact</h3>
        <p><C>effective date, how users will be notified of changes, and privacy contact email.</C></p>
        <p>Support: <Confirm>{SUPPORT_PLACEHOLDER}</Confirm></p>

        <h2 id="terms">Terms of use</h2>
        <p>
          By using Wake Lite, including adding the connector in your AI app, you agree to these terms.{' '}
          <C>governing law and venue.</C>
        </p>

        <h3>Service description</h3>
        <p>
          Wake Lite is free, provided as is, and read-only. It offers illustrative triage, CSV math, placeholder benchmarks, and static examples. It does not monitor your books live.
        </p>

        <h3>No professional advice</h3>
        <p>
          Wake Lite output is for general operational thinking only. It is not tax, legal, accounting, investment, or other professional advice. You are responsible for decisions you make with your own advisors and systems.
        </p>

        <h3>Placeholder and benchmark data</h3>
        <p>
          Numbers from the benchmark, search, fetch, and "what Wake would flag" tools are illustrative placeholders. Do not treat them as industry facts, Wake customer data, or advice to act.
        </p>

        <h3>Rate limits and fair use</h3>
        <p>
          Free use is limited to 20 tool calls per UTC day per caller. Do not try to get around the limit.{' '}
          <C>whether Bliztic may change limits or suspend access without notice.</C>
        </p>

        <h3>Acceptable use</h3>
        <p>You agree not to:</p>
        <ul>
          <li>Use Wake Lite to break the law or the rights of others.</li>
          <li>Probe or overload the service, bypass rate limits, or interfere with other users.</li>
          <li>Send malware or content meant to disrupt processing.</li>
          <li>Present Wake Lite as connected to your live books, or as certified Wake findings.</li>
        </ul>
        <p>Wake Lite does not sign users in. You control what your AI app sends to it.</p>

        <h3>Third-party AI apps</h3>
        <p>
          Your use of Claude, ChatGPT, or another AI app is governed by that provider's terms and privacy policy. They may process and store conversation content under their own settings.
        </p>

        <h3>Warranties and liability</h3>
        <p><C>standard warranty disclaimer and liability cap language with counsel.</C></p>
        <p>Wake Lite is experimental connector software. Rate limits are best effort. Outages or incorrect results may occur.</p>

        <h3>Relationship to full Wake</h3>
        <p>Links in tool results may point to wakepe.com. Those pages and paid Wake services are separate.</p>

        <SupportBlock />
      </main>
      <ListingFooter />
    </div>
  );
}
