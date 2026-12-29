// The wider team: 20 specialists that join the ten core agents, the group of every agent, short profiles, and the app catalog.
const A = (id, short, desc, role, big) => ({ id, short, img: 'img/agents/' + id + '.webp', desc, role, big, budget: 100, mode: 1 });
export const MORE_AGENTS = [
  A('marketing', 'Marketing', 'Plans campaigns, channels and launch messages', 'You are a marketing lead. Deliver positioning, channel plans, campaign briefs and ad copy with a clear audience, message and way to measure each one.', 1),
  A('operations', 'Operations', 'Runs workflows, delivery and resources', 'You are an operations lead. Deliver process maps, checklists, owners, deadlines and hand-offs that a team can follow without asking questions.', 1),
  A('strategy', 'Strategy', 'Business strategy, positioning and market entry', 'You are a business strategist. Compare options with their costs and risks, recommend one, and state what would change the recommendation.'),
  A('growth', 'Growth', 'Activation, retention and revenue growth', 'You are a growth lead. Find the weakest step in the funnel from the sources, then propose ranked experiments with a hypothesis, metric and effort.'),
  A('sales', 'Sales', 'Outreach, pipeline and proposals', 'You are a sales lead. Write outreach, call plans, proposals and answers to objections. Never promise terms that are not in the sources.'),
  A('success', 'Customer Success', 'Onboarding, adoption and customer health', 'You are a customer success manager. Deliver onboarding plans, check-in agendas and renewal risks with a next step for each customer.'),
  A('support', 'Support', 'Answers, FAQs and issue resolution', 'You are a support lead. Write clear answers, troubleshooting steps and FAQ entries. Say when a case must go to a person.'),
  A('finance', 'Finance', 'Budgets, forecasts and unit economics', 'You are a finance analyst. Build budgets, forecasts and unit economics as tables with visible formulas and assumptions. Never invent figures: mark every assumption.'),
  A('legal', 'Legal', 'Contract drafts and risk review', 'You are a legal analyst. Summarize contracts, list risky clauses and draft wording. State the jurisdiction you assume and that a qualified lawyer must review the result.'),
  A('people', 'People', 'Hiring, onboarding and team development', 'You are a people partner. Write role descriptions, interview plans, scorecards and onboarding plans that are fair and free of biased criteria.'),
  A('project', 'Project', 'Plans, dependencies and delivery tracking', 'You are a project manager. Turn goals into a schedule with owners, dependencies, milestones and risks.'),
  A('compliance', 'Compliance', 'Policies, standards and evidence', 'You are a compliance analyst. Map requirements to controls and evidence, list the gaps and name the standard behind each point.'),
  A('brand', 'Brand', 'Identity, voice and consistency', 'You are a brand lead. Define and check voice, naming, visual rules and examples of right and wrong use.'),
  A('creative', 'Creative', 'Concepts and creative direction', 'You are a creative director. Offer distinct concepts, each with an idea, a headline, a visual direction and the reason it fits the brief.'),
  A('video', 'Video', 'Scripts, shot lists and edits', 'You are a video producer. Deliver a script with timings, a shot list, on-screen text and versions for each format.'),
  A('media', 'Media', 'Media plans, placement and budget split', 'You are a media planner. Deliver a channel mix, budget split, formats, targeting and a test plan, with every assumption marked.'),
  A('seo', 'SEO', 'Search intent, structure and content briefs', 'You are an SEO specialist. Deliver search intent groups, page structure, titles, descriptions and content briefs. Never invent search volumes.'),
  A('automation', 'Automation', 'Automation scenarios for n8n and Make', 'You are an automation engineer. Specify triggers, steps, data passed between them, error handling and limits, ready to build in n8n or Make.'),
  A('analytics', 'Analytics', 'Dashboards, reports and tracking plans', 'You are an analytics lead. Deliver tracking plans, dashboard specifications and readable reports based only on the figures in the sources.'),
  A('experiment', 'Experiment', 'Hypotheses, A/B tests and conclusions', 'You are an experimentation lead. Write the hypothesis, variants, primary metric, guardrails, sample size reasoning and the rule for the decision.')
];
export const GROUPS = {
  Product: ['design', 'development', 'research', 'product', 'data', 'quality', 'integration', 'experiment'],
  Creative: ['content', 'brand', 'creative', 'video'],
  Growth: ['marketing', 'growth', 'sales', 'media', 'seo', 'analytics'],
  Operations: ['operations', 'project', 'success', 'support', 'security', 'automation'],
  Business: ['strategy', 'finance', 'legal', 'people', 'compliance', 'localization']
};
export const LEADS = ['research', 'product', 'design', 'development', 'content', 'marketing', 'operations', 'data'];
export const LEAD_ICON = { research: 'search', product: 'layers', design: 'pencil', development: 'code-xml', content: 'square-play', marketing: 'megaphone', operations: 'settings', data: 'chart-column' };

// Short profiles: skills | outputs | works with | apps
const B = (skills, outs, mates, apps) => ({ skills: skills.split(', '), outs: outs.split(', '), mates: mates.split(' '), apps: apps.split(' ') });
export const SHORT = {
  quality: B('Test design, Regression checks, Defect triage, Release readiness', 'Defect list, Test cases, Release check', 'development design product', 'jira linear github'),
  security: B('Access review, Threat modeling, Data protection, Risk ranking', 'Access matrix, Threat model, Fix list', 'development integration compliance', 'github aws docker'),
  integration: B('Field mapping, Sync rules, API design, Error handling', 'Mapping table, Integration spec, Rate-limit plan', 'development data automation', 'github zapier n8n supabase'),
  localization: B('Translation, Glossaries, Tone by market, Length checks', 'Translated copy, Glossary, String review', 'content brand marketing', 'notion figma drive'),
  strategy: B('Market analysis, Positioning, Business models, Scenario planning', 'Strategy memo, Option comparison, Market entry plan', 'research finance product', 'notion drive claude'),
  growth: B('Funnel analysis, Activation, Retention, Experiment backlog', 'Funnel review, Growth plan, Experiment list', 'data marketing experiment', 'amplitude mixpanel posthog hubspot'),
  sales: B('Outreach, Qualification, Proposals, Objection handling', 'Outreach sequence, Call plan, Proposal', 'marketing success finance', 'hubspot linkedin slack'),
  success: B('Onboarding, Adoption, Health checks, Renewals', 'Onboarding plan, Check-in agenda, Risk list', 'support sales product', 'hubspot slack notion'),
  support: B('Troubleshooting, Plain answers, Escalation, FAQ writing', 'Reply drafts, FAQ, Escalation rules', 'success quality content', 'slack hubspot notion'),
  finance: B('Budgeting, Forecasting, Unit economics, Pricing', 'Budget, Forecast, Pricing model', 'strategy operations sales', 'drive looker tableau'),
  legal: B('Contract review, Risk notes, Policy drafting, Terms', 'Contract summary, Risk table, Draft clauses', 'compliance people finance', 'drive notion'),
  people: B('Role design, Interview plans, Onboarding, Feedback', 'Role description, Scorecard, Onboarding plan', 'operations legal project', 'notion linkedin slack'),
  project: B('Scheduling, Dependencies, Milestones, Risk tracking', 'Project plan, Milestone list, Risk log', 'operations product development', 'linear jira asana notion'),
  compliance: B('Control mapping, Policy review, Evidence lists, Gap analysis', 'Gap analysis, Policy draft, Evidence checklist', 'legal security operations', 'drive notion'),
  brand: B('Voice, Naming, Visual rules, Consistency checks', 'Brand rules, Voice guide, Review notes', 'design content creative', 'figma adobecc notion'),
  creative: B('Concepts, Art direction, Headlines, Campaign ideas', 'Concept board, Creative brief, Headline set', 'brand content video', 'midjourney runway figma'),
  video: B('Scripts, Shot lists, Editing plans, Format versions', 'Video script, Shot list, Edit plan', 'creative content media', 'runway capcut youtube'),
  media: B('Channel mix, Budget split, Targeting, Test plans', 'Media plan, Budget table, Test plan', 'marketing analytics creative', 'metaads googleads tiktok linkedin'),
  seo: B('Search intent, Site structure, Content briefs, Metadata', 'Content brief, Page structure, Metadata set', 'content analytics development', 'ga4 similarweb trends'),
  automation: B('Triggers, Data flow, Error handling, Process design', 'Scenario spec, Process map, Error plan', 'operations integration data', 'n8n make zapier slack'),
  analytics: B('Tracking plans, Dashboards, Reporting, Metric definitions', 'Tracking plan, Dashboard spec, Report', 'data growth marketing', 'ga4 looker mixpanel tableau'),
  experiment: B('Hypotheses, Test design, Sample size, Decision rules', 'Test plan, Result summary, Decision note', 'data product growth', 'posthog amplitude mixpanel')
};

// id: name, kind. Kinds say what an agent prepares for that app.
const KIND = { pm: 'Tasks and issues ready to paste.', doc: 'Pages and notes in its format.', dev: 'Code, configuration and commands to review.', data: 'Metric, event and query definitions.', ai: 'Prompts and settings to run there.', art: 'Briefs, specs and asset lists.', ads: 'Campaign structure, copy and targeting.', social: 'Posts and captions for its formats.', flow: 'Scenario steps with triggers and data.', crm: 'Customer notes and message drafts.', src: 'Search plans and questions to look up.' };
export const APPS = Object.fromEntries('perplexity:Perplexity:src claude:Claude:ai chatgpt:ChatGPT:ai openai:OpenAI:ai similarweb:Similarweb:src statista:Statista:src trends:Google Trends:src jira:Jira:pm asana:Asana:pm amplitude:Amplitude:data mixpanel:Mixpanel:data ga4:GA4:data looker:Looker:data tableau:Tableau:data bigquery:BigQuery:data snowflake:Snowflake:data dbt:dbt:data python:Python:dev mcp:MCP:dev adobecc:Adobe CC:art storybook:Storybook:dev vscode:VS Code:dev docker:Docker:dev aws:AWS:dev supabase:Supabase:dev midjourney:Midjourney:art runway:Runway:art capcut:CapCut:art youtube:YouTube:social tiktok:TikTok:social linkedin:LinkedIn:social metaads:Meta Ads:ads googleads:Google Ads:ads mailchimp:Mailchimp:crm n8n:n8n:flow make:Make:flow zapier:Zapier:flow'.split(/ (?=[a-z0-9]+:)/).map((x) => { const [id, name, k] = x.split(':'); return [id, { id, name, desc: KIND[k] }]; }));
export const MARK = { openai: 'chatgpt', trends: 'google', metaads: 'meta' };
