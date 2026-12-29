import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';
import { MCP_URL } from '../lite.config';
import { copyText } from '../lib/copy';
import { track } from '../lib/analytics';

/*
 * Step guide shown in our tab after someone copies the address and opens
 * another agent. Illustrations are simple mock-ups, not the real screens.
 * Labels follow each product's help pages, checked 28 December 2026:
 * - ChatGPT: help.openai.com/en/articles/12584461 and developers.openai.com/api/docs/guides/custom-mcp-server.
 *   Plugins, plus button, Add custom MCP server, Server URL, Create as a plugin, then install.
 *   UNVERIFIED: whether personal Plus or Pro accounts can add one. The help page lists Business and Enterprise/Edu.
 *   UNVERIFIED: the exact Plugins URL. https://chatgpt.com/plugins is the address the earlier page used.
 * - Grok: docs.x.ai/grok/connectors (updated 10 October 2026). New Connector, then Custom, then the server URL.
 * - Gemini: support.google.com/gemini/answer/17209137. Settings, then Connected Apps, Add a custom app, Next.
 *   UNVERIFIED: the alternate path through Personal Intelligence.
 * - Copilot Studio: learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent.
 *   Tools, Add a tool, New tool, Model Context Protocol, Server URL, Create.
 * - Muse and other agents: generic steps only. UNVERIFIED: Muse has no checked setup screen here.
 */

export interface GuideStep {
  text: string;
  /** Short label drawn in the mock-up */
  art: ArtKind;
  target: string;
}

type ArtKind = 'menu' | 'plus' | 'form' | 'button' | 'list' | 'chat';

export interface Guide {
  id: string;
  name: string;
  steps: GuideStep[];
  stuck: string;
}

export const GUIDES: Record<string, Guide> = {
  chatgpt: {
    id: 'chatgpt', name: 'ChatGPT',
    steps: [
      { text: 'In Plugins, select the plus button, then Add custom MCP server.', art: 'plus', target: 'Add custom MCP server' },
      { text: 'Name it Wake Lite and paste the address as the Server URL.', art: 'form', target: 'Server URL' },
      { text: 'Select Create as a plugin, then install it.', art: 'button', target: 'Create as a plugin' },
    ],
    stuck: 'Check the address is exactly the one above. Some plans and workspaces only let an admin add a custom MCP server. If you do not see Plugins, ask your admin.',
  },
  grok: {
    id: 'grok', name: 'Grok',
    steps: [
      { text: 'On the connectors page, select New Connector, then Custom.', art: 'button', target: 'New Connector' },
      { text: 'Paste the address as the server URL.', art: 'form', target: 'Server URL' },
      { text: 'Finish any sign-in it asks for.', art: 'button', target: 'Connect' },
    ],
    stuck: 'Check the address is exactly the one above. If Grok asks you to sign in, finish that and try again.',
  },
  gemini: {
    id: 'gemini', name: 'Gemini',
    steps: [
      { text: 'Open Settings, then Connected Apps.', art: 'menu', target: 'Connected Apps' },
      { text: 'Under Custom apps, choose Add a custom app.', art: 'button', target: 'Add a custom app' },
      { text: 'Paste the address and select Next.', art: 'form', target: 'Next' },
    ],
    stuck: 'Check the address is exactly the one above. If you do not see Connected Apps, open Personal Intelligence, then Connected Apps. Custom apps need a personal Google account with History on.',
  },
  copilot: {
    id: 'copilot', name: 'Copilot Studio',
    steps: [
      { text: 'Open your agent and go to Tools.', art: 'menu', target: 'Tools' },
      { text: 'Select Add a tool, then New tool.', art: 'button', target: 'Add a tool' },
      { text: 'Select Model Context Protocol.', art: 'list', target: 'Model Context Protocol' },
      { text: 'Name it Wake Lite, paste the address as the Server URL, and select Create.', art: 'form', target: 'Server URL' },
    ],
    stuck: 'Check the address is exactly the one above. Copilot Studio needs a work account. If it asks for authentication, choose None.',
  },
  muse: {
    id: 'muse', name: 'Muse',
    steps: [
      { text: 'Add a remote MCP server and paste the address.', art: 'form', target: 'Server URL' },
      { text: 'Choose Streamable HTTP and no auth.', art: 'list', target: 'Streamable HTTP' },
    ],
    stuck: 'Check the address is exactly the one above. Use a remote MCP server with Streamable HTTP and no auth.',
  },
  other: {
    id: 'other', name: 'your agent',
    steps: [
      { text: 'Add a remote MCP server and paste the address.', art: 'form', target: 'Server URL' },
      { text: 'Choose Streamable HTTP and no auth.', art: 'list', target: 'Streamable HTTP' },
    ],
    stuck: 'Check the address is exactly the one above. Use a remote MCP server with Streamable HTTP and no auth. The settings file below can help too.',
  },
};

/** Open the agent beside our window on a wide screen. Fall back to a new tab. */
export function openAgent(url: string) {
  const wide = window.matchMedia('(min-width: 900px)').matches && !window.matchMedia('(pointer: coarse)').matches;
  if (wide) {
    const screenW = window.screen.availWidth || window.outerWidth;
    const screenH = window.screen.availHeight || window.outerHeight;
    const width = Math.max(640, Math.round(screenW / 2));
    const left = Math.max(0, screenW - width);
    const popup = window.open(url, 'wake-lite-agent', `popup=yes,width=${width},height=${screenH},left=${left},top=0`);
    if (popup) {
      try { popup.opener = null; } catch { /* ignore */ }
      return;
    }
  }
  window.open(url, '_blank', 'noopener');
}

function Art({ kind, target }: { kind: ArtKind; target: string }) {
  const hi = '#5b2bd6';
  return (
    <figure className="gd-art">
      <svg viewBox="0 0 320 132" role="img" aria-label={`Illustration: ${target}`}>
        <rect x="1" y="1" width="318" height="130" rx="14" fill="#f7f5fc" stroke="#e4def6" />
        <rect x="1" y="1" width="318" height="26" rx="14" fill="#efeafb" />
        <circle cx="16" cy="14" r="3.5" fill="#d5cdf0" />
        <circle cx="28" cy="14" r="3.5" fill="#d5cdf0" />
        <circle cx="40" cy="14" r="3.5" fill="#d5cdf0" />
        {kind === 'plus' && (
          <>
            <rect x="18" y="44" width="150" height="12" rx="6" fill="#e4def6" />
            <rect x="18" y="68" width="110" height="12" rx="6" fill="#e4def6" />
            <circle cx="276" cy="52" r="16" fill={hi} />
            <path d="M276 44v16M268 52h16" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            <rect x="108" y="78" width="192" height="32" rx="8" fill="#fff" stroke={hi} strokeWidth="2" />
            <text x="204" y="99" textAnchor="middle" fontSize="12" fill={hi} fontFamily="inherit">{target}</text>
            <path d="M276 70v8" stroke={hi} strokeWidth="2" />
          </>
        )}
        {kind === 'menu' && (
          <>
            <rect x="18" y="42" width="120" height="74" rx="8" fill="#fff" stroke="#e4def6" />
            <rect x="30" y="54" width="80" height="8" rx="4" fill="#e4def6" />
            <rect x="30" y="72" width="96" height="22" rx="6" fill="#ece6ff" stroke={hi} strokeWidth="2" />
            <text x="78" y="87" textAnchor="middle" fontSize="11" fill={hi} fontFamily="inherit">{target}</text>
            <rect x="30" y="100" width="70" height="8" rx="4" fill="#e4def6" />
            <rect x="156" y="48" width="144" height="10" rx="5" fill="#e4def6" />
            <rect x="156" y="68" width="120" height="10" rx="5" fill="#e4def6" />
          </>
        )}
        {kind === 'form' && (
          <>
            <rect x="22" y="42" width="70" height="8" rx="4" fill="#cfc6ea" />
            <rect x="22" y="56" width="276" height="24" rx="7" fill="#fff" stroke="#d9d3ea" />
            <text x="32" y="72" fontSize="11" fill="#8b86a0" fontFamily="inherit">Wake Lite</text>
            <rect x="22" y="88" width="64" height="8" rx="4" fill={hi} />
            <rect x="22" y="100" width="276" height="22" rx="7" fill="#fff" stroke={hi} strokeWidth="2" />
            <text x="32" y="115" fontSize="11" fill="#5d5a69" fontFamily="ui-monospace, Menlo, monospace">https://mcp.wakepe.com/mcp</text>
          </>
        )}
        {kind === 'button' && (
          <>
            <rect x="22" y="46" width="180" height="10" rx="5" fill="#e4def6" />
            <rect x="22" y="66" width="140" height="10" rx="5" fill="#e4def6" />
            <rect x="150" y="86" width="148" height="30" rx="9" fill={hi} />
            <text x="224" y="106" textAnchor="middle" fontSize="12" fill="#fff" fontFamily="inherit">{target}</text>
          </>
        )}
        {kind === 'list' && (
          <>
            <rect x="22" y="42" width="276" height="24" rx="7" fill="#fff" stroke="#e4def6" />
            <rect x="22" y="72" width="276" height="26" rx="7" fill="#ece6ff" stroke={hi} strokeWidth="2" />
            <text x="36" y="90" fontSize="12" fill={hi} fontFamily="inherit">{target}</text>
            <rect x="22" y="104" width="276" height="18" rx="7" fill="#fff" stroke="#e4def6" />
          </>
        )}
        {kind === 'chat' && (
          <>
            <rect x="22" y="44" width="200" height="28" rx="10" fill="#ece6ff" />
            <rect x="90" y="84" width="208" height="28" rx="10" fill={hi} />
          </>
        )}
      </svg>
      <figcaption>Illustration</figcaption>
    </figure>
  );
}

export default function StepGuide({ guide, copyFailed, onConnected, extra }: {
  guide: Guide;
  copyFailed: boolean;
  onConnected: () => void;
  extra?: ReactNode;
}) {
  const [step, setStep] = useState(0);
  const [addr, setAddr] = useState<'idle' | 'ok' | 'failed'>(copyFailed ? 'failed' : 'idle');
  const [stepsCopy, setStepsCopy] = useState<'idle' | 'ok' | 'failed'>('idle');
  const [stuck, setStuck] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const total = guide.steps.length;
  const current = guide.steps[step];

  useEffect(() => { setStep(0); setStuck(false); setStepsCopy('idle'); }, [guide.id]);
  useEffect(() => { if (copyFailed) setAddr('failed'); }, [copyFailed]);

  const copyAddress = async () => {
    const ok = await copyText(MCP_URL);
    setAddr(ok ? 'ok' : 'failed');
    if (ok) track('lite_address_copy', { what: 'address' });
  };
  const stepsText = guide.steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n') + `\nAddress: ${MCP_URL}`;
  const copySteps = async () => {
    const ok = await copyText(stepsText);
    setStepsCopy(ok ? 'ok' : 'failed');
  };

  return (
    <div className="gd">
      <p className="gd-count" aria-live="polite">Step {step + 1} of {total}</p>
      <div className="gd-step">
        <span className="gd-num" aria-hidden>{step + 1}</span>
        <p>{current.text}</p>
      </div>
      <Art kind={current.art} target={current.target} />
      <div className="gd-nav">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          <ArrowLeft aria-hidden />Back
        </button>
        <button type="button" onClick={() => setStep((s) => Math.min(total - 1, s + 1))} disabled={step === total - 1}>
          Next<ArrowRight aria-hidden />
        </button>
      </div>

      <p className="cd-label">Wake Lite address</p>
      <div className="cd-copy">
        <code>{MCP_URL}</code>
        <button type="button" aria-label="Copy address" onClick={copyAddress}>
          {addr === 'ok' ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span role="status">{addr === 'ok' ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      {addr === 'failed' && (
        <div className="cd-fallback">
          <label htmlFor="cd-guide-address">Could not copy. Select the address below and copy it yourself.</label>
          <div className="cd-fallback-row">
            <input id="cd-guide-address" ref={input} type="text" readOnly value={MCP_URL}
              onFocus={(e) => e.currentTarget.select()} onClick={(e) => e.currentTarget.select()} />
            <button type="button" onClick={() => { input.current?.select(); copyAddress(); }}><Copy aria-hidden />Copy</button>
          </div>
        </div>
      )}

      <button type="button" className="gd-copy-steps" onClick={copySteps}>
        {stepsCopy === 'ok' ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span role="status">{stepsCopy === 'ok' ? 'Steps copied' : stepsCopy === 'failed' ? 'Could not copy steps' : 'Copy steps'}</span>
      </button>

      <div className="gd-actions">
        <button type="button" className="cd-next" onClick={onConnected}>It’s connected</button>
        <button type="button" className="gd-stuck" aria-expanded={stuck} onClick={() => setStuck((v) => !v)}>Stuck?</button>
      </div>
      {stuck && <p className="cd-small" role="status">{guide.stuck}</p>}
      {extra}
    </div>
  );
}
