import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { X, ArrowLeft, ArrowUpRight, Copy, Check } from 'lucide-react';
import {
  ADDRESS, CLIENTS, FIRST_QUESTION, OTHER_STEPS, IS_PREVIEW, MCP_URL, OFFER_UPDATES, PRIVACY_URL, WAKE_URL,
  configFile, teamNote, terminalCommand, type Client,
} from '../lite.config';
import { track } from '../lib/analytics';
import { copyText } from '../lib/copy';
import { isEmail, saveEmail } from '../lib/updates';
import Mark from './Mark';
import StepGuide, { GUIDES, openAgent } from './StepGuide';

/** 'menu', 'other', 'done' or an agent's id */
export type View = string;

function CopyRow({ text, what, multi = false, words = false }: { text: string; what: string; multi?: boolean; words?: boolean }) {
  const [state, setState] = useState<'idle' | 'ok' | 'failed'>('idle');
  return (
    <div className={`cd-copy${multi ? ' cd-copy--multi' : ''}${words ? ' cd-copy--words' : ''}`}>
      <code>{text}</code>
      <button type="button" aria-label={`Copy ${what}`} onClick={async () => {
        const ok = await copyText(text);
        setState(ok ? 'ok' : 'failed');
        if (ok) track('lite_address_copy', { what });
      }}>
        {state === 'ok' ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span role="status">{state === 'ok' ? 'Copied' : state === 'failed' ? 'Select it to copy' : 'Copy'}</span>
      </button>
    </div>
  );
}

const Closed = () => (
  <p className="cd-closed">Wake Lite connections have not opened yet, so there is no address to give you today. Please check back soon.</p>
);

function ClientPanel({ client, opened, onConnected }: { client: Client; opened: boolean; onConnected: () => void }) {
  const [copied, setCopied] = useState(false);
  const small = window.matchMedia('(max-width: 599.98px)').matches;
  const link = client.mode === 'link';
  if (!ADDRESS) return <Closed />;

  const text = client.message ? client.message(ADDRESS) : ADDRESS;
  const what = client.message ? 'message' : 'address';
  // the click both copies the address and opens the agent
  const open = () => {
    track('lite_client_open', { client: client.id });
    if (!link) copyText(text).then(setCopied);
  };
  const outside = client.href(ADDRESS).startsWith('https:') ? { target: '_blank', rel: 'noopener' } : {};

  return (
    <>
      {small && client.computer && <p className="cd-closed">Adding Wake Lite to {client.name} takes a computer. Open this page on one to continue.</p>}
      <ol className="cd-steps">{client.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <a className="go" href={client.href(ADDRESS)} {...outside} onClick={open}>
        {link ? (opened ? `Open ${client.name} again` : `Add to ${client.name}`) : `Copy ${what} and open ${client.name}`}
        <ArrowUpRight aria-hidden />
      </a>
      {copied && <p className="cd-small" role="status">The {what} is on your clipboard, ready to paste.</p>}
      <p className="cd-label">{client.message ? 'Message to send' : 'Wake Lite address'}</p>
      <CopyRow text={text} what={what} multi={!!client.message} words={!!client.message} />
      {client.note && <p className="cd-small">{client.note}</p>}
      <button type="button" className="cd-next" onClick={onConnected}>It’s connected</button>
    </>
  );
}

type CopyState = 'idle' | 'ok' | 'failed';
interface CopyControl {
  state: CopyState;
  copy: () => void;
}

function CopyFeedback({ copy }: { copy: CopyControl }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <p className={'cd-copied' + (copy.state === 'ok' ? '' : ' cd-copied--empty')} role="status">
        {copy.state === 'ok' && <><Check aria-hidden />Copied</>}
      </p>
      {copy.state === 'failed' && (
        <div className="cd-fallback">
          <label htmlFor="cd-fallback-address">Could not copy. Select the address below and copy it yourself.</label>
          <div className="cd-fallback-row">
            <input id="cd-fallback-address" ref={input} type="text" readOnly value={MCP_URL}
              onFocus={(e) => e.currentTarget.select()} onClick={(e) => e.currentTarget.select()} />
            <button type="button" aria-label="Copy address" onClick={() => {
              input.current?.select();
              copy.copy();
            }}><Copy aria-hidden />Copy</button>
          </div>
        </div>
      )}
    </>
  );
}

function PastePanel({ client, copy, guide, onGuide, onConnected }: { client: Client; copy: CopyControl; guide: boolean; onGuide: () => void; onConnected: () => void }) {
  const small = window.matchMedia('(max-width: 599.98px)').matches;
  if (!ADDRESS) return <Closed />;
  const href = client.href(MCP_URL);
  if (guide && GUIDES[client.id]) {
    return <StepGuide guide={GUIDES[client.id]} copyFailed={copy.state === 'failed'} onConnected={onConnected} />;
  }
  return (
    <>
      <CopyFeedback copy={copy} />
      {small && client.computer && <p className="cd-closed">Adding Wake Lite to {client.name} takes a computer. Open this page on one to continue.</p>}
      <ol className="cd-steps">{client.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      {href ? (
        <a className="go cd-paste-action" href={href} target="_blank" rel="noopener" onClick={(e) => {
          e.preventDefault();
          copy.copy();
          openAgent(href);
          track('lite_client_open', { client: client.id });
          onGuide();
        }}>
          Copy address and open {client.name}<ArrowUpRight aria-hidden />
        </a>
      ) : (
        <button type="button" className="go cd-paste-action" onClick={() => { copy.copy(); onGuide(); }}>Copy address<Copy aria-hidden /></button>
      )}
      {client.note && <p className="cd-small">{client.note}</p>}
      <button type="button" className="cd-next" onClick={onConnected}>It’s connected</button>
    </>
  );
}

function OtherPanel({ copy, guide, onGuide, onConnected }: { copy: CopyControl; guide: boolean; onGuide: () => void; onConnected: () => void }) {
  if (!ADDRESS) return <Closed />;
  const extras = (
      <div className="cd-other-more">
      <details className="cd-more">
        <summary>Settings file</summary>
        <CopyRow text={configFile(ADDRESS)} what="settings file" multi />
        <p className="cd-small">Most agents read this format. A few name the outer key differently.</p>
      </details>
      <details className="cd-more">
        <summary>Claude Code</summary>
        <CopyRow text={terminalCommand(ADDRESS)} what="command" multi />
      </details>
      <details className="cd-more">
        <summary>Someone else runs our agent</summary>
        <CopyRow text={teamNote(ADDRESS)} what="team note" multi words />
      </details>
      </div>
  );
  if (guide) {
    return <StepGuide guide={GUIDES.other} copyFailed={copy.state === 'failed'} onConnected={onConnected} extra={extras} />;
  }
  return (
    <>
      <CopyFeedback copy={copy} />
      <ol className="cd-steps">{OTHER_STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
      <button type="button" className="go" onClick={() => { copy.copy(); onGuide(); }}>Copy address<Copy aria-hidden /></button>
      {extras}
      <button type="button" className="cd-next" onClick={onConnected}>It’s connected</button>
    </>
  );
}

function Updates({ agent, verdict }: { agent: string; verdict: string }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'invalid' | 'failed'>('idle');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) { setState('invalid'); return; }
    setState('saving');
    try {
      await saveEmail(email, agent, verdict);
      track('lite_updates_submit');
      setState('done');
    } catch {
      track('lite_updates_error');
      setState('failed');
    }
  };
  if (state === 'done') return <p className="cd-text" role="status">{IS_PREVIEW ? 'Preview: nothing was saved.' : 'Thank you. We’ll be in touch when there is something worth showing you.'}</p>;
  return (
    <form className="cd-updates" onSubmit={submit} noValidate>
      <label htmlFor="lite-email">Want to hear what Wake can do next? <span>Optional</span></label>
      <div>
        <input id="lite-email" type="email" inputMode="email" autoComplete="email" placeholder="you@company.com" value={email}
          onChange={(e) => { setEmail(e.target.value); setState('idle'); }} aria-invalid={state === 'invalid'} aria-describedby="lite-email-n" />
        <button type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Saving' : 'Keep me posted'}</button>
      </div>
      <p className="cd-small" id="lite-email-n" role={state === 'invalid' || state === 'failed' ? 'alert' : undefined}>
        {state === 'invalid' ? 'That email does not look complete.'
          : state === 'failed' ? 'That did not save. Please try again, or write to support@wakepe.com.'
          : <>News about Wake only. Unsubscribe any time. <a href={PRIVACY_URL}>Privacy</a></>}
      </p>
    </form>
  );
}

function DonePanel({ agent }: { agent: string }) {
  const [verdict, setVerdict] = useState('');
  return (
    <>
      <p className="cd-text">Start a new conversation with something real. Not sure where to begin?</p>
      <CopyRow text={FIRST_QUESTION} what="question" multi words />
      <p className="cd-label" id="cd-v">Was the answer better?</p>
      <div className="cd-verdict" role="group" aria-labelledby="cd-v">
        {[['clear', 'Clearly'], ['some', 'Somewhat'], ['none', 'Not yet']].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={verdict === v} onClick={() => { setVerdict(v); track('lite_second_answer', { verdict: v, agent }); }}>{l}</button>
        ))}
      </div>
      <div aria-live="polite">
        {verdict === 'none' && (
          <p className="cd-text">Try something you know the answer to, with the details you would give a new colleague. If it still falls short, tell us at support@wakepe.com.</p>
        )}
        {verdict && verdict !== 'none' && (
          <>
            <p className="cd-text">
              That was one person with one agent. Picture everyone in your organization working from that.{' '}
              <a href={WAKE_URL} onClick={() => track('lite_wake_interest', { verdict })}>See what Wake does</a>
            </p>
            {OFFER_UPDATES && <Updates agent={agent} verdict={verdict} />}
          </>
        )}
      </div>
    </>
  );
}

export default function ConnectDialog({ view, onView, onClose }: { view: View | null; onView: (v: View) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [opened, setOpened] = useState('');
  const [agent, setAgent] = useState('');
  const [guide, setGuide] = useState(false);
  const client = CLIENTS.find((c) => c.id === view);
  const [copy, setCopy] = useState<{ id: string; state: CopyState }>({ id: '', state: 'idle' });
  const copyAttempt = useRef(0);
  const clearCopy = () => {
    copyAttempt.current += 1;
    setCopy({ id: '', state: 'idle' });
  };
  const startCopy = (id: string) => {
    if (!MCP_URL) return;
    const attempt = ++copyAttempt.current;
    setCopy({ id, state: 'idle' });
    copyText(MCP_URL).then((ok) => {
      if (attempt !== copyAttempt.current) return;
      setCopy({ id, state: ok ? 'ok' : 'failed' });
      if (ok) track('lite_address_copy', { what: 'address' });
    });
  };
  const copyControl: CopyControl = {
    state: copy.id === view ? copy.state : 'idle',
    copy: () => { if (view) startCopy(view); },
  };

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (view && !d.open) d.showModal();
    if (!view && d.open) d.close();
    if (view) { d.scrollTop = 0; titleRef.current?.focus({ preventScroll: true }); }
    if (view && view !== 'menu' && view !== 'done') setAgent(view);
  }, [view]);

  const pick = (c: Client, e: MouseEvent) => {
    track('lite_client_select', { client: c.id, place: 'menu' });
    const real = c.mode === 'link' && ADDRESS;
    if (real) { track('lite_client_open', { client: c.id }); setOpened(c.id); } // the link itself opens the agent
    else if (ADDRESS && MCP_URL) {
      startCopy(c.id);
      const href = c.href(MCP_URL);
      if (href) {
        e.preventDefault();
        openAgent(href);
        track('lite_client_open', { client: c.id });
      }
      setGuide(true);
    } else e.preventDefault();
    onView(c.id);
  };
  const close = () => { clearCopy(); setGuide(false); onClose(); };
  const connected = () => { track('lite_connect_confirm', { client: view }); onView('done'); };

  const guideName = view === 'other' ? 'your agent' : client && client.mode !== 'link' ? client.name : '';
  const title = view === 'done' ? 'Now ask it something' : guide && guideName ? 'Now in ' + guideName : view === 'other' ? 'Your own agent' : client ? client.name : 'Where do you work?';

  return (
    <dialog ref={ref} className="cd" aria-labelledby="cd-title" onClose={close} onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div className="cd-in">
        <div className="cd-top">
          {view && view !== 'menu' && <button type="button" className="cd-icon" aria-label="Back to all agents" onClick={() => { clearCopy(); setGuide(false); onView('menu'); }}><ArrowLeft aria-hidden /></button>}
          {client && <Mark client={client} />}
          <h2 id="cd-title" ref={titleRef} tabIndex={-1}>{title}</h2>
          <button type="button" className="cd-icon cd-x" aria-label="Close" onClick={close}><X aria-hidden /></button>
        </div>

        {IS_PREVIEW && !MCP_URL && view !== 'done' && (
          <p className="cd-closed">Preview: the address is a stand-in, so agents will open but the connection will not complete.</p>
        )}

        {view === 'menu' && (
          <>
            <p className="cd-text">Choose your agent and we’ll take you to the right place in it.</p>
            <div className="cd-grid">
              {CLIENTS.map((c) => {
                const outside = c.href(ADDRESS).startsWith('https:') ? { target: '_blank', rel: 'noopener' } : {};
                return c.mode === 'link' && ADDRESS ? (
                  <a key={c.id} className="cd-tile" href={c.href(ADDRESS)} {...outside} onClick={(e) => pick(c, e)}><Mark client={c} />{c.name}</a>
                ) : c.mode === 'paste' && MCP_URL && c.href(MCP_URL) ? (
                  <a key={c.id} className="cd-tile" href={c.href(MCP_URL)} target="_blank" rel="noopener" onClick={(e) => pick(c, e)}><Mark client={c} />{c.name}</a>
                ) : (
                  <button key={c.id} type="button" className="cd-tile" onClick={(e) => pick(c, e)}><Mark client={c} />{c.name}</button>
                );
              })}
            </div>
            <button type="button" className="cd-other" onClick={() => { track('lite_client_select', { client: 'other', place: 'menu' }); startCopy('other'); setGuide(true); onView('other'); }}>
              <span>Connect a different agent<small>Custom builds, internal tools, anything that supports MCP</small></span>
              <ArrowUpRight aria-hidden />
            </button>
          </>
        )}
        {client && (client.mode === 'link'
          ? <ClientPanel key={client.id} client={client} opened={opened === client.id} onConnected={connected} />
          : <PastePanel key={client.id} client={client} copy={copyControl} guide={guide} onGuide={() => setGuide(true)} onConnected={connected} />)}
        {view === 'other' && <OtherPanel copy={copyControl} guide={guide} onGuide={() => setGuide(true)} onConnected={connected} />}
        {view === 'done' && <DonePanel agent={agent} />}
      </div>
    </dialog>
  );
}
