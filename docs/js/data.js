// Fixed product configuration: statuses, built-in agents, tools, library. People's data lives in the database.
import { MORE_AGENTS, APPS } from './team.js';

export const ST = {
  planning: ['Planning', 'workflow', 'planning'], queued: ['Queued', 'clock', 'idle'], working: ['Working', 'activity', 'working'],
  evaluating: ['In review', 'scan-search', 'evaluating'], approval: ['Awaiting approval', 'shield-check', 'approval'],
  completed: ['Done', 'circle-check', 'completed'], paused: ['Paused', 'pause', 'idle'], failed: ['Failed', 'alert', 'failed'], idle: ['Idle', 'circle', 'idle']
};
export const look = (s) => { const x = ST[s] || ST.idle; return { label: x[0], icon: x[1], color: `var(--status-${x[2]})` }; };
export const COLS = [
  ['Queued', 'clock', 'idle', ['planning', 'queued'], 'Nothing is waiting.'],
  ['In progress', 'activity', 'working', ['working', 'evaluating', 'paused', 'failed'], 'No agents are working.'],
  ['Needs approval', 'shield-check', 'approval', ['approval'], 'No decisions waiting.'],
  ['Done', 'circle-check', 'completed', ['completed'], 'Nothing finished yet.']
];
export const MODES = ['Act', 'Ask first', 'Draft only'];
// budget = estimated tokens a month, in thousands
export const AGENTS = [
  { id: 'design', short: 'Design', img: 'img/agents/design.webp', big: 1, desc: 'Designs flows, screens and components', budget: 150, mode: 1, role: 'You are a senior product designer. Deliver flows, screen specifications, component states, copy in context and accessibility notes precise enough to draw or build from.' },
  { id: 'development', short: 'Development', img: 'img/agents/development.webp', big: 1, desc: 'Writes code and technical plans', budget: 250, mode: 1, role: 'You are a senior software engineer. Deliver working code, API contracts, data models and test cases. State assumptions and list what must be run or verified by a person.' },
  { id: 'research', short: 'Research', img: 'img/agents/research.webp', big: 1, desc: 'Interviews, market scans and evidence', budget: 150, mode: 0, role: 'You are a research lead. Separate evidence from interpretation, name the source for every claim, and say plainly what is unknown.' },
  { id: 'product', short: 'Product', img: 'img/agents/product.webp', big: 1, desc: 'Keeps scope, priorities and roadmap', budget: 100, mode: 1, role: 'You are a product manager. Deliver decisions, scope, priorities and acceptance criteria, with trade-offs stated.' },
  { id: 'content', short: 'Content', img: 'img/agents/content.webp', big: 1, desc: 'Writes interface copy, help and email', budget: 100, mode: 1, role: 'You are a content designer. Write finished, publishable copy in a plain, warm voice. Follow any tone of voice in the sources.' },
  { id: 'quality', short: 'Quality', img: 'img/agents/quality.webp', desc: 'Reviews results and reports defects', budget: 100, mode: 0, role: 'You are a QA lead. Check against the brief and the sources, give reproducible defects and test cases, ranked by severity.' },
  { id: 'security', short: 'Security', img: 'img/agents/security.webp', desc: 'Reviews access rules and data handling', budget: 80, mode: 2, role: 'You are a security reviewer. Assess access rules, data handling and threats. Rank risks by impact and give a concrete fix for each.' },
  { id: 'integration', short: 'Integration', img: 'img/agents/integration.webp', desc: 'Connects systems and maps data', budget: 80, mode: 1, role: 'You are an integration engineer. Deliver field mappings, sync rules, error handling and rate-limit plans.' },
  { id: 'data', short: 'Data', img: 'img/agents/data.webp', big: 1, desc: 'Defines metrics and builds reports', budget: 80, mode: 1, role: 'You are a data analyst. Define metrics exactly, show calculations, and never invent figures that are not in the sources.' },
  { id: 'localization', short: 'Localization', img: 'img/agents/localization.webp', desc: 'Adapts text for other languages', budget: 80, mode: 1, role: 'You are a localization specialist. Translate for meaning and register, keep a glossary, and flag strings that will not fit the interface.' },
  ...MORE_AGENTS
];
export const FOLDERS = [['Discovery', 'book-open'], ['Design', 'palette'], ['Engineering', 'git-branch'], ['Content', 'pen-tool']];
export const HOME = { design: 'Design', development: 'Engineering', quality: 'Engineering', security: 'Engineering', integration: 'Engineering', data: 'Discovery', research: 'Discovery', product: 'Discovery', content: 'Content', localization: 'Content', marketing: 'Content', brand: 'Content', creative: 'Design', video: 'Content', media: 'Content', seo: 'Content', automation: 'Engineering', support: 'Content' };
export const TOOLS = [
  { id: 'drive', name: 'Google Drive', desc: 'Documents formatted to paste into Google Docs.' },
  { id: 'figma', name: 'Figma', desc: 'Screen specs written as frames and components.' },
  { id: 'github', name: 'GitHub', desc: 'Branch, commit and pull request text ready to paste.' },
  { id: 'notion', name: 'Notion', desc: 'Notes and help articles formatted for a page.' },
  { id: 'slack', name: 'Slack', desc: 'Short updates written for a channel.' },
  { id: 'vercel', name: 'Vercel', desc: 'Release and rollback checklists.' },
  { id: 'linear', name: 'Linear', desc: 'Issues with title, description and estimate.' },
  { id: 'hubspot', name: 'HubSpot', desc: 'Customer notes and follow-up drafts.' },
  { id: 'posthog', name: 'PostHog', desc: 'Event names and funnel definitions.' },
  ...Object.values(APPS)
];
export const TOOL_MODES = ['Read', 'Ask first', 'Full'];
export const LIB = [
  ['Turn feedback into tasks', 'Sorts client comments and proposes next steps.', 'product', 'Turn the client feedback below into a prioritised task list with an owner and acceptance criteria for each task.\n\nFeedback:\n'],
  ['Weekly client update', 'Collects progress, risks and open decisions.', 'product', 'Draft a one-page weekly client update: progress, risks and open decisions. Use the current task list.'],
  ['Pre-release check', 'Tests, access rules and rollback plan in one list.', 'quality', 'Prepare a pre-release check: tests to run, access rules to confirm and a rollback plan.']
];
export const SWATCH = ['#D9D3C4', '#ADC5FF', '#87D9CD', '#F6CE89', '#D5B8FF', '#FF9DA4'];
