/**
 * WAKE LITE: everything that changes between now and launch lives in this file.
 */

/**
 * The address of the Wake Lite MCP server, e.g. 'https://mcp.wakepe.com/lite'.
 * THE ONE SETTING THE PAGE CANNOT LAUNCH WITHOUT. While it is empty the connect
 * menu opens but says the connection is not live yet, and sends nobody anywhere.
 */
// TEST CONNECTOR: a public Vercel preview of the Wake Lite MCP server (ace-mvp
// branch cursor/wake-lite-v1-3186), no sign-in, 5 tools. The production URL is
// still to be confirmed. Swap it in here before launch.
export const MCP_URL: string =
  'https://ace-mvp-git-cursor-wake-lite-v1-3186-wake8.vercel.app/api/mcp';

/** The name people see in their agent */
export const MCP_NAME = 'Wake Lite';
const MCP_KEY = 'wake-lite';

/** Preview builds use a reserved example address so the whole flow can be reviewed. */
export const IS_PREVIEW = import.meta.env.VITE_LITE_PREVIEW === '1';
export const ADDRESS = MCP_URL || (IS_PREVIEW ? 'https://mcp.example.com/wake-lite' : '');

/* ── Where people can connect ──
   'link'  = the agent accepts an install link that fills everything in.
   'paste' = the agent opens at the right page and the address is pasted.
   Steps follow each product's own help pages, checked 24 December 2026
   (Muse: 28 December 2026).
   Test every one against the live server before launch. */

export interface Client {
  id: string;
  name: string;
  /** A key in marks.ts, or an image in public/logos */
  mark?: string;
  img?: string;
  mode: 'link' | 'paste';
  href: (address: string) => string;
  steps: string[];
  /** What gets copied, when the agent takes a message rather than the bare address */
  message?: (address: string) => string;
  note?: string;
  /** Cannot be set up from a phone */
  computer?: boolean;
}

const httpConfig = (url: string) => ({ type: 'http', url });

export const CLIENTS: Client[] = [
  {
    id: 'claude', name: 'Claude', mark: 'claude', mode: 'link',
    href: (u) => `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(MCP_NAME)}&connectorUrl=${encodeURIComponent(u)}`,
    steps: ['Claude opens with Wake Lite already filled in.', 'Review it and confirm.'],
    note: 'On a Team or Enterprise plan, an owner adds it once for everyone.',
  },
  {
    id: 'chatgpt', name: 'ChatGPT', img: 'logos/ai/openai.png', mode: 'paste',
    href: () => 'https://chatgpt.com/plugins',
    steps: ['Select the plus button, then Add custom MCP server.', 'Name it Wake Lite and paste the address as the Server URL.', 'Select Create as a plugin, then install it.'],
    note: 'Some plans and workspaces need an admin to allow this.',
  },
  {
    id: 'gemini', name: 'Gemini', img: 'logos/ai/gemini.png', mode: 'paste',
    href: () => 'https://gemini.google.com/apps',
    steps: ['Under Custom apps, choose Add a custom app.', 'Paste the address and select Next.', 'Follow the prompts to finish.'],
    note: 'Google currently offers this in the US, on personal accounts.',
  },
  {
    id: 'copilot', name: 'Copilot Studio', img: 'logos/microsoft-copilot.png', mode: 'paste',
    href: () => 'https://copilotstudio.microsoft.com/',
    steps: ['Open your agent, go to Tools and select Add a tool.', 'Choose Model Context Protocol.', 'Name it Wake Lite and paste the address as the Server URL.'],
  },
  {
    id: 'grok', name: 'Grok', img: 'logos/ai/grok.png', mode: 'paste',
    href: () => 'https://grok.com/connectors',
    steps: ['Select New Connector, then Custom.', 'Paste the address.', 'Finish any sign-in it asks for.'],
  },
  {
    id: 'muse', name: 'Muse', img: 'logos/ai/muse.png', mode: 'paste',
    href: () => 'https://muse.ai/',
    // Muse has no form for this: people ask for the connector in a chat
    message: (u) => `Create a custom connector for this remote MCP server, then connect to it. Name: ${MCP_NAME}. Transport: streamable HTTP. Address: ${u}`,
    steps: ['Paste the message into a chat with Muse and send it.', 'Approve the connector when Muse asks.'],
    note: 'Muse is not available in every country yet.',
  },
];

/** For any other agent */
export const configFile = (u: string) => JSON.stringify({ mcpServers: { [MCP_KEY]: httpConfig(u) } }, null, 2);
export const terminalCommand = (u: string) => `claude mcp add --transport http ${MCP_KEY} ${u}`;
export const teamNote = (u: string) =>
  `Could you add Wake Lite to our agent? It connects over MCP as a remote (HTTP) server. The address is ${u} and there is no cost or license.`;

/** Offer an optional email field after someone says the second answer was better. */
// Off until the lite_contacts Supabase migration has been run.
export const OFFER_UPDATES = false;

export const WAKE_URL = '/';
export const PRIVACY_URL = 'https://www.wakepe.com/privacy';

/**
 * Verified side-by-side results. The evidence section does not render at all
 * until there is at least one entry, so visitors never see an empty frame or a
 * mock-up. Every entry must be a real, reproducible run, quoted as produced.
 */
export interface Evidence {
  question: string;
  environment: string;
  ranOn: string; // e.g. "14 January 2027"
  without: string;
  withLite: string;
  /** How somebody else can reproduce it */
  method: string;
}
export const EVIDENCE: Evidence[] = [];

/** Offered once Wake Lite is connected, for people who are unsure what to ask first. */
export const FIRST_QUESTION =
  'Here is what happened this week: [paste your notes]. What deserves my attention first, and why?';

/* ── Hero messages ──
   Each ad links to /lite?a=<key>, so the first line on the page repeats the
   promise the visitor just clicked. No key, or an unknown one, shows "test". */

export interface HeroMessage {
  line1: string;
  line2: string;
  lede: string;
}

export const HERO: Record<string, HeroMessage> = {
  test: {
    line1: "Don’t take our word for it.",
    line2: 'Put Wake to the test',
    lede: 'Organizations license Wake’s intelligence. Wake Lite lets you try it free, inside the AI platform you already use.',
  },
  access: {
    line1: 'Commercial intelligence,',
    line2: 'without the commitment',
    lede: 'Organizations license Wake’s intelligence. Wake Lite lets you experience it free, inside the AI platform you already use.',
  },
  missing: {
    line1: 'Your tools are capable.',
    line2: "See what they’re missing",
    lede: 'Wake Lite brings the intelligence organizations license from Wake into the AI platform you already use. Free to try.',
  },
  confidence: {
    line1: 'We could tell you what Wake does.',
    line2: "We’d rather you found out",
    lede: 'Wake Lite puts the intelligence organizations license into the AI platform you already use. Free, so you can draw your own conclusion.',
  },
  introduction: {
    line1: 'This is only',
    line2: 'the introduction',
    lede: 'Wake Lite is a free first look at the intelligence organizations license from Wake, inside the AI platform you already use.',
  },
};
