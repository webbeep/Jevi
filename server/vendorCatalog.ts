/**
 * Official pricing pages for common software products.
 * A price question that names one of these reads that page. The list is products, not answers.
 */

export interface VendorPage {
  id: string;
  /** Display name first. Longer aliases are matched before shorter ones. */
  names: string[];
  url: string;
  /** Hosts that count as this product's own site. Exact host, ignoring a leading www. */
  hosts: string[];
  /** When set, the path has to include this. Keeps one company's products apart. */
  path?: string;
  /** A same-host page that announces a pricing change. Prices are not taken from anywhere else. */
  announce?: string;
  /** Help-only products are not quoted as prices. */
  quote?: boolean;
}

function page(id: string, names: string[], url: string, hosts: string[], path?: string, announce?: string): VendorPage {
  return { id, names, url, hosts, path, announce };
}

export const VENDOR_PAGES: readonly VendorPage[] = [
  page('notion', ['Notion'], 'https://www.notion.com/pricing', ['notion.com', 'notion.so'], '/pricing'),
  page('coda', ['Coda'], 'https://coda.io/pricing', ['coda.io'], '/pricing'),
  page('slack', ['Slack'], 'https://slack.com/pricing', ['slack.com'], '/pricing'),
  page('linear', ['Linear'], 'https://linear.app/pricing', ['linear.app'], '/pricing'),
  page('jira', ['Jira'], 'https://www.atlassian.com/software/jira/pricing', ['atlassian.com'], '/software/jira'),
  page('confluence', ['Confluence'], 'https://www.atlassian.com/software/confluence/pricing', ['atlassian.com'], '/software/confluence'),
  page('trello', ['Trello'], 'https://trello.com/pricing', ['trello.com'], '/pricing'),
  page('asana', ['Asana'], 'https://asana.com/pricing', ['asana.com'], '/pricing'),
  page('monday', ['Monday'], 'https://monday.com/pricing', ['monday.com'], '/pricing'),
  page('clickup', ['ClickUp'], 'https://clickup.com/pricing', ['clickup.com'], '/pricing'),
  page('airtable', ['Airtable'], 'https://www.airtable.com/pricing', ['airtable.com'], '/pricing'),
  page('hubspot', ['HubSpot'], 'https://www.hubspot.com/pricing/sales', ['hubspot.com'], '/pricing'),
  page('zoho', ['Zoho CRM', 'Zoho'], 'https://www.zoho.com/crm/zohocrm-pricing.html', ['zoho.com'], '/crm'),
  page('salesforce', ['Salesforce'], 'https://www.salesforce.com/crm/pricing/', ['salesforce.com'], '/pricing'),
  page('pipedrive', ['Pipedrive'], 'https://www.pipedrive.com/en/pricing', ['pipedrive.com'], '/pricing'),
  page('close', ['Close'], 'https://www.close.com/pricing', ['close.com'], '/pricing'),
  page('copper', ['Copper'], 'https://www.copper.com/pricing', ['copper.com'], '/pricing'),
  page('freshsales', ['Freshsales'], 'https://www.freshworks.com/crm/pricing/', ['freshworks.com'], '/crm'),
  page('workspace', ['Google Workspace'], 'https://workspace.google.com/pricing', ['workspace.google.com']),
  page('meet', ['Google Meet'], 'https://workspace.google.com/pricing', ['workspace.google.com']),
  page('zoom', ['Zoom'], 'https://zoom.us/pricing', ['zoom.us', 'zoom.com'], '/pricing'),
  page('disney', ['Disney+', 'Disney Plus'], 'https://www.disneyplus.com/', ['disneyplus.com']),
  page('hulu', ['Hulu'], 'https://www.hulu.com/', ['hulu.com', 'help.hulu.com']),
  page('netflix', ['Netflix'], 'https://help.netflix.com/en/node/24926', ['netflix.com', 'help.netflix.com']),
  page('spotify', ['Spotify'], 'https://www.spotify.com/us/premium/', ['spotify.com']),
  page('youtube', ['YouTube Premium', 'YouTube'], 'https://www.youtube.com/premium', ['youtube.com'], '/premium'),
  page('figma', ['Figma'], 'https://www.figma.com/pricing/', ['figma.com'], '/pricing'),
  page('microsoft365', ['Microsoft 365'], 'https://www.microsoft.com/en-us/microsoft-365/business/microsoft-365-plans-and-pricing', ['microsoft.com'], 'microsoft-365'),
  page('teams', ['Microsoft Teams'], 'https://www.microsoft.com/en-us/microsoft-teams/compare-microsoft-teams-options', ['microsoft.com'], 'microsoft-teams'),
  page('dropbox', ['Dropbox'], 'https://www.dropbox.com/plans', ['dropbox.com'], '/plans'),
  page('box', ['Box'], 'https://www.box.com/pricing', ['box.com'], '/pricing'),
  page('github', ['GitHub'], 'https://github.com/pricing', ['github.com'], '/pricing'),
  page('gitlab', ['GitLab'], 'https://about.gitlab.com/pricing/', ['gitlab.com'], '/pricing'),
  page('bitbucket', ['Bitbucket'], 'https://www.atlassian.com/software/bitbucket/pricing', ['atlassian.com'], '/software/bitbucket'),
  page('intercom', ['Intercom'], 'https://www.intercom.com/pricing', ['intercom.com'], '/pricing'),
  page('zendesk', ['Zendesk'], 'https://www.zendesk.com/pricing/', ['zendesk.com'], '/pricing'),
  page('front', ['Front'], 'https://front.com/pricing', ['front.com'], '/pricing'),
  page('helpscout', ['Help Scout'], 'https://www.helpscout.com/pricing/', ['helpscout.com'], '/pricing'),
  page('wrike', ['Wrike'], 'https://www.wrike.com/price-vah/', ['wrike.com'], '/price'),
  page('salesflare', ['Salesflare'], 'https://salesflare.com/pricing', ['salesflare.com'], '/pricing'),
  page('mailchimp', ['Mailchimp'], 'https://mailchimp.com/pricing/marketing/', ['mailchimp.com'], '/pricing'),
  page('klaviyo', ['Klaviyo'], 'https://www.klaviyo.com/pricing', ['klaviyo.com'], '/pricing'),
  page('shopify', ['Shopify'], 'https://www.shopify.com/pricing', ['shopify.com'], '/pricing'),
  page('webflow', ['Webflow'], 'https://webflow.com/pricing', ['webflow.com'], '/pricing'),
  page('squarespace', ['Squarespace'], 'https://www.squarespace.com/pricing', ['squarespace.com'], '/pricing'),
  page('canva', ['Canva'], 'https://www.canva.com/pricing/', ['canva.com'], '/pricing'),
  page('miro', ['Miro'], 'https://miro.com/pricing/', ['miro.com'], '/pricing'),
  page('loom', ['Loom'], 'https://www.loom.com/pricing', ['loom.com'], '/pricing'),
  page('calendly', ['Calendly'], 'https://calendly.com/pricing', ['calendly.com'], '/pricing'),
  page('onepassword', ['1Password'], 'https://1password.com/pricing', ['1password.com'], '/pricing'),
  page('docusign', ['DocuSign'], 'https://www.docusign.com/pricing', ['docusign.com'], '/pricing'),
  page('grammarly', ['Grammarly'], 'https://www.grammarly.com/plans', ['grammarly.com'], '/plans'),
  page('vercel', ['Vercel'], 'https://vercel.com/pricing', ['vercel.com'], '/pricing'),
  page('netlify', ['Netlify'], 'https://www.netlify.com/pricing/', ['netlify.com'], '/pricing'),
  page('cloudflare', ['Cloudflare'], 'https://www.cloudflare.com/plans/', ['cloudflare.com'], '/plans'),
  page('sentry', ['Sentry'], 'https://sentry.io/pricing/', ['sentry.io'], '/pricing'),
  page('datadog', ['Datadog'], 'https://www.datadoghq.com/pricing/', ['datadoghq.com'], '/pricing'),
  page('beehiiv', ['beehiiv'], 'https://www.beehiiv.com/pricing', ['beehiiv.com'], '/pricing', 'https://www.beehiiv.com/blog/beehiiv-pricing-2026'),
  page('kit', ['Kit', 'ConvertKit'], 'https://help.kit.com/en/articles/4494683-creator-vs-pro-choose-the-right-plan', ['kit.com', 'help.kit.com'], '/creator-vs-pro'),
  page('turso', ['Turso'], 'https://turso.tech/pricing', ['turso.tech'], '/pricing'),
  page('simpleanalytics', ['Simple Analytics'], 'https://www.simpleanalytics.com/pricing', ['simpleanalytics.com'], '/pricing'),
  page('learnworlds', ['LearnWorlds'], 'https://www.learnworlds.com/pricing/', ['learnworlds.com'], '/pricing'),
  page('instantly', ['Instantly'], 'https://instantly.ai/pricing', ['instantly.ai'], '/pricing'),
  page('surfer', ['Surfer'], 'https://surfer.ai/pricing/', ['surfer.ai', 'surferseo.com'], '/pricing'),
  page('acuity', ['Acuity Scheduling'], 'https://acuityscheduling.com/pricing', ['acuityscheduling.com'], '/pricing'),
  page('twenty', ['Twenty'], 'https://twenty.com/pricing', ['twenty.com'], '/pricing'),
  page('keap', ['Keap'], 'https://keap.com/pricing', ['keap.com'], '/pricing'),
  page('elevenlabs', ['ElevenLabs'], 'https://elevenlabs.io/pricing', ['elevenlabs.io'], '/pricing'),
  page('sortly', ['Sortly'], 'https://www.sortly.com/pricing/', ['sortly.com'], '/pricing'),
  page('otter', ['Otter'], 'https://otter.ai/pricing', ['otter.ai'], '/pricing'),
  page('synthesia', ['Synthesia'], 'https://www.synthesia.io/pricing', ['synthesia.io'], '/pricing'),
  { ...page('ghost', ['Ghost'], 'https://ghost.org/help/manage-your-subscription/', ['ghost.org'], '/manage-your-subscription'), quote: false },
  { ...page('framer', ['Framer'], 'https://www.framer.com/help/articles/subscriptions-and-charges/', ['framer.com'], '/subscriptions-and-charges'), quote: false },
  { ...page('linkedin', ['LinkedIn'], 'https://www.linkedin.com/help/linkedin/answer/a545578', ['linkedin.com'], '/answer/a545578'), quote: false },
];

const NAMES = VENDOR_PAGES
  .flatMap((vendor) => vendor.names.map((name) => ({ name, vendor })))
  .sort((a, b) => b.name.length - a.name.length);

const MARKET = /\b(?:stock|stocks|share price|shares|crypto|bitcoin|ethereum|ticker|nasdaq|nyse|forex|exchange rate)\b/i;
const PRICE = /\b(?:pric(?:e|es|ing)|costs?|cheapest|how much)\b/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Products named in the text. A short name has to be capitalized, so "close the deal" is not Close. */
export function vendorsNamed(text: string): VendorPage[] {
  const spans: { start: number; end: number; vendor: VendorPage }[] = [];
  for (const { name, vendor } of NAMES) {
    const flags = name.length <= 5 ? 'g' : 'gi';
    const body = escapeRegExp(name);
    const start = /\w/.test(name[0] ?? '') ? '\\b' : '';
    const end = /\w/.test(name[name.length - 1] ?? '') ? '\\b' : '(?!\\w)';
    const re = new RegExp(`${start}${body}${end}`, flags);
    for (const match of text.matchAll(re)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (spans.some((span) => start < span.end && end > span.start)) continue;
      spans.push({ start, end, vendor });
    }
  }
  const found: VendorPage[] = [];
  for (const span of spans) {
    if (!found.includes(span.vendor)) found.push(span.vendor);
  }
  return found;
}

/** A software price question: it names a mapped product, compares two of them, or asks for the cheapest tool in a category. */
export function softwarePriceAsk(query: string): boolean {
  if (MARKET.test(query)) return false;
  const named = vendorsNamed(query);
  // "Zoom Pro vs Google Meet for a small team" names two products and no price word. The pages are still the prices.
  if (named.length >= 2 && /\b(?:vs\.?|versus|compare)\b/i.test(query)) return true;
  if (!PRICE.test(query)) return false;
  if (named.length) return true;
  return /\b(?:cheapest|best|affordable)\b/i.test(query) && /\b(?:crm|saas|software|platform|app|tool)\b/i.test(query);
}

export function vendorHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/** This URL is one of these products' own pages. */
export function isVendorUrl(url: string, vendors: readonly VendorPage[]): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const path = parsed.pathname.toLowerCase();
  return vendors.some((vendor) => vendor.hosts.includes(host) && (!vendor.path || path.includes(vendor.path)));
}

/** Products a set of search rows talks about, most mentioned first. At most three. */
export function vendorsMentioned(rows: readonly { title?: string; snippet?: string }[]): VendorPage[] {
  const counts = new Map<string, { vendor: VendorPage; n: number }>();
  for (const row of rows) {
    for (const vendor of vendorsNamed(`${row.title ?? ''} ${row.snippet ?? ''}`)) {
      const have = counts.get(vendor.id);
      if (have) have.n += 1;
      else counts.set(vendor.id, { vendor, n: 1 });
    }
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).slice(0, 3).map((item) => item.vendor);
}
