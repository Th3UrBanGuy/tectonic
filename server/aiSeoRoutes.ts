import express from 'express';
import { getCachedBootstrap } from './bootstrapCache.js';

export const aiSeoRouter = express.Router();

const AI_BOT_UA_RE =
  /(gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|google-extended|googlebot|bingbot|applebot|duckassistbot|meta-externalagent|youbot|cohere-ai|ccbot|bytespider|amazonbot|facebookexternalhit|linkedinbot|twitterbot|slackbot)/i;

export function isAiOrSearchBot(userAgent?: string | string[]): boolean {
  if (!userAgent) return false;
  const ua = Array.isArray(userAgent) ? userAgent.join(' ') : userAgent;
  return AI_BOT_UA_RE.test(ua);
}

function getBaseUrl(req: express.Request): string {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'tect0nic.com')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function escHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escXml(value: unknown): string {
  return escHtml(value);
}

async function buildLlmsTxt(baseUrl: string): Promise<string> {
  const { jsonBuffer } = await getCachedBootstrap();
  const parsed = JSON.parse(jsonBuffer.toString('utf8')) as { data: any };
  const d = parsed.data;

  const lines: string[] = [
    `# TECTONIC — ${d.hero?.tagline || 'Architecting Tomorrow'}`,
    '',
    `> ${d.hero?.description || d.company?.about?.lead || 'Integrated software development, robotics & automation, and enterprise consultancy.'}`,
    '',
    `- Website: ${baseUrl}`,
    `- Location: ${d.contact?.city || 'Chattogram, Bangladesh'}`,
    `- Email: ${d.contact?.email || 'support@tect0nic.com'}`,
    `- Phone: ${d.contact?.phoneDisplay || ''}`,
    `- Full Machine-Readable Knowledge Base: ${baseUrl}/llms-full.txt`,
    '',
    '## Core Pages',
    `- [Overview & Flagship Work](${baseUrl}/): Company overview, technology stack, and interactive portfolio.`,
    `- [Projects](${baseUrl}/projects): Enterprise software, AI, IoT, and robotics platforms built by TECTONIC.`,
    `- [Engineering Wings](${baseUrl}/wings): Specialized R&D divisions (${(d.wings || []).map((w: any) => w.name).join(', ')}).`,
    `- [Clients & Partners](${baseUrl}/clients): Organizations and industries we partner with.`,
    `- [Company & Leadership](${baseUrl}/company): Story, engineering pillars, and leadership team.`,
    `- [Internship Program](${baseUrl}/internship): Engineering cohorts and talent portal.`,
    `- [Contact HQ](${baseUrl}/contact): Direct inquiry dispatch and headquarters info.`,
    '',
    '## Engineering Wings',
  ];

  for (const w of d.wings || []) {
    lines.push(`- **${w.name}** (${w.tagline || ''}): ${w.summary || ''}`);
  }

  lines.push('', '## Flagship Projects');
  for (const p of (d.projects || []).slice(0, 12)) {
    const linkPart = p.liveUrl ? ` — ${p.liveUrl}` : '';
    lines.push(`- **${p.title}** [${p.category || 'Engineering'}]: ${p.tagline || p.description || ''}${linkPart}`);
  }

  return lines.join('\n');
}

async function buildLlmsFullTxt(baseUrl: string): Promise<string> {
  const { jsonBuffer } = await getCachedBootstrap();
  const parsed = JSON.parse(jsonBuffer.toString('utf8')) as { data: any };
  const d = parsed.data;

  const lines: string[] = [
    `# TECTONIC — Complete Knowledge Base`,
    `Canonical URL: ${baseUrl}`,
    `Tagline: ${d.hero?.tagline || 'Architecting Tomorrow'}`,
    '',
    '## About TECTONIC',
    d.company?.about?.headline || '',
    d.company?.about?.lead || '',
    d.company?.about?.story || '',
    '',
    '### Key Metrics',
  ];

  for (const s of d.company?.about?.stats || []) {
    lines.push(`- ${s.label}: ${s.value}`);
  }

  lines.push('', '## Engineering Pillars');
  for (const pillar of d.company?.pillars || []) {
    lines.push(`- **${pillar.title}**: ${pillar.description || ''}`);
  }

  lines.push('', '## Leadership Team');
  for (const m of d.company?.members || []) {
    lines.push(`- **${m.name}** — ${m.role || ''}${m.bio ? `: ${m.bio}` : ''}`);
  }

  lines.push('', '## Specialized Engineering Wings');
  for (const w of d.wings || []) {
    lines.push(`### ${w.name}`);
    if (w.tagline) lines.push(`- Tagline: ${w.tagline}`);
    if (w.summary) lines.push(`- Summary: ${w.summary}`);
    if (Array.isArray(w.capabilities) && w.capabilities.length) {
      lines.push(`- Capabilities: ${w.capabilities.join(', ')}`);
    }
    if (Array.isArray(w.stack) && w.stack.length) {
      lines.push(`- Tech Stack: ${w.stack.join(', ')}`);
    }
    lines.push('');
  }

  lines.push('## Projects Portfolio');
  for (const p of d.projects || []) {
    lines.push(`### ${p.title}`);
    lines.push(`- Category: ${p.category || 'Engineering'} | Year: ${p.year || ''}`);
    if (p.tagline) lines.push(`- Summary: ${p.tagline}`);
    if (p.description) lines.push(`- Details: ${p.description}`);
    if (Array.isArray(p.stack) && p.stack.length) lines.push(`- Stack: ${p.stack.join(', ')}`);
    if (p.liveUrl) lines.push(`- Live URL: ${p.liveUrl}`);
    if (p.repoUrl) lines.push(`- Repository: ${p.repoUrl}`);
    if (p.docsUrl) lines.push(`- Documentation: ${p.docsUrl}`);
    lines.push('');
  }

  lines.push('## Clients & Ecosystem Partners');
  for (const partner of d.partners || []) {
    const profile = d.clientProfiles?.[partner.slug || partner.id] || {};
    lines.push(
      `- **${partner.name}** (${partner.sector || 'Enterprise'}): ${profile.collaborationSummary || partner.summary || ''}`,
    );
  }

  lines.push('', '## Contact & Headquarters');
  lines.push(`- Address: ${d.contact?.address || d.contact?.city || 'Chattogram, Bangladesh'}`);
  lines.push(`- Email: ${d.contact?.email || 'support@tect0nic.com'}`);
  if (d.contact?.phoneDisplay) lines.push(`- Phone: ${d.contact.phoneDisplay}`);

  return lines.join('\n');
}

async function buildAiSemanticHtml(req: express.Request): Promise<string> {
  const baseUrl = getBaseUrl(req);
  const cleanPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
  const canonicalUrl = `${baseUrl}${cleanPath}`;
  const { jsonBuffer } = await getCachedBootstrap();
  const parsed = JSON.parse(jsonBuffer.toString('utf8')) as { data: any };
  const d = parsed.data;

  const title = `TECTONIC — ${d.hero?.tagline || 'Architecting Tomorrow'} | Software, Robotics, IoT & AI Engineering`;
  const description =
    d.hero?.description ||
    d.company?.about?.lead ||
    "Architecting tomorrow's infrastructure through integrated software development, robotics & automation, and enterprise consultancy services.";

  const websiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'TECTONIC',
    alternateName: ['tect0nic', 'Tectonic', 'TECT0NIC'],
    url: baseUrl,
  };

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'TECTONIC',
    alternateName: 'tect0nic',
    url: baseUrl,
    logo: `${baseUrl}/icon-512.png`,
    email: d.contact?.email || 'support@tect0nic.com',
    telephone: d.contact?.phoneDisplay || undefined,
    description,
    address: {
      '@type': 'PostalAddress',
      addressLocality: d.contact?.city || 'Chattogram',
      addressCountry: 'BD',
    },
    founder: (d.company?.members || []).map((m: any) => ({
      '@type': 'Person',
      name: m.name,
      jobTitle: m.role,
    })),
    knowsAbout: [
      'Enterprise Software Engineering',
      'Robotics & Embedded Automation',
      'IoT Infrastructure',
      'AI & Machine Learning Systems',
      'Cloud Architecture & Consultancy',
    ],
  };

  const projectsLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'TECTONIC Flagship Engineering Projects',
    itemListElement: (d.projects || []).map((p: any, idx: number) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'CreativeWork',
        name: p.title,
        description: p.description || p.tagline,
        url: p.liveUrl || `${baseUrl}/projects`,
        keywords: Array.isArray(p.stack) ? p.stack.join(', ') : undefined,
      },
    })),
  };

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is TECTONIC (tect0nic.com)?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: description,
        },
      },
      {
        '@type': 'Question',
        name: 'What engineering wings and services does TECTONIC operate?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: (d.wings || [])
            .map((w: any) => `${w.name}: ${w.summary || w.tagline || ''}`)
            .join(' | '),
        },
      },
      {
        '@type': 'Question',
        name: 'How can organizations contact TECTONIC?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Email ${d.contact?.email || 'support@tect0nic.com'} or visit ${baseUrl}/contact (${d.contact?.city || 'Chattogram, Bangladesh'}).`,
        },
      },
    ],
  };

  const projectsHtml = (d.projects || [])
    .map(
      (p: any) => `
      <article>
        <h3>${escHtml(p.title)}</h3>
        <p><strong>Category:</strong> ${escHtml(p.category || 'Engineering')} ${p.year ? `(${escHtml(p.year)})` : ''}</p>
        <p>${escHtml(p.description || p.tagline || '')}</p>
        ${
          Array.isArray(p.stack) && p.stack.length
            ? `<p><strong>Technology Stack:</strong> ${escHtml(p.stack.join(', '))}</p>`
            : ''
        }
        ${p.liveUrl ? `<p><a href="${escHtml(p.liveUrl)}">Live Deployment</a></p>` : ''}
      </article>`,
    )
    .join('\n');

  const wingsHtml = (d.wings || [])
    .map(
      (w: any) => `
      <article>
        <h3>${escHtml(w.name)} — ${escHtml(w.tagline || '')}</h3>
        <p>${escHtml(w.summary || '')}</p>
        ${
          Array.isArray(w.capabilities) && w.capabilities.length
            ? `<ul>${w.capabilities.map((c: string) => `<li>${escHtml(c)}</li>`).join('')}</ul>`
            : ''
        }
      </article>`,
    )
    .join('\n');

  const partnersHtml = (d.partners || [])
    .map((partner: any) => {
      const profile = d.clientProfiles?.[partner.slug || partner.id] || {};
      return `<li><strong>${escHtml(partner.name)}</strong> (${escHtml(partner.sector || 'Partner')}): ${escHtml(profile.collaborationSummary || partner.summary || '')}</li>`;
    })
    .join('\n');

  const membersHtml = (d.company?.members || [])
    .map(
      (m: any) =>
        `<li><strong>${escHtml(m.name)}</strong> — ${escHtml(m.role || '')}${m.bio ? `: ${escHtml(m.bio)}` : ''}</li>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(description)}" />
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
  <link rel="icon" type="image/svg+xml" href="${escHtml(baseUrl)}/favicon.svg" />
  <link rel="icon" type="image/png" sizes="32x32" href="${escHtml(baseUrl)}/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="${escHtml(baseUrl)}/favicon-16.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="${escHtml(baseUrl)}/apple-touch-icon.png" />
  <link rel="manifest" href="${escHtml(baseUrl)}/site.webmanifest" />
  <link rel="canonical" href="${escHtml(canonicalUrl)}" />
  <link rel="alternate" type="text/markdown" href="${escHtml(baseUrl)}/llms.txt" title="TECTONIC LLMs Knowledge Base" />
  <link rel="alternate" type="text/markdown" href="${escHtml(baseUrl)}/llms-full.txt" title="TECTONIC Full Knowledge Base" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escHtml(title)}" />
  <meta property="og:description" content="${escHtml(description)}" />
  <meta property="og:url" content="${escHtml(canonicalUrl)}" />
  <meta property="og:site_name" content="TECTONIC" />
  <meta property="og:image" content="${escHtml(baseUrl)}/icon-512.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${escHtml(baseUrl)}/icon-512.png" />
  <script type="application/ld+json">${JSON.stringify(websiteLd)}</script>
  <script type="application/ld+json">${JSON.stringify(organizationLd)}</script>
  <script type="application/ld+json">${JSON.stringify(projectsLd)}</script>
  <script type="application/ld+json">${JSON.stringify(faqLd)}</script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 960px; margin: 2rem auto; padding: 0 1.25rem; line-height: 1.65; color: #111827; background: #fafaf9; }
    header, section, footer { margin-bottom: 2.25rem; }
    nav a { margin-right: 1rem; color: #0f766e; text-decoration: none; font-weight: 600; }
    article { border: 1px solid #e5e7eb; border-radius: 10px; padding: 1rem 1.25rem; margin-bottom: 1rem; background: #ffffff; }
    h1, h2, h3 { line-height: 1.25; }
  </style>
</head>
<body>
  <header>
    <p><strong>TECTONIC</strong> — ${escHtml(d.hero?.tagline || 'Architecting Tomorrow')}</p>
    <h1>${escHtml(d.company?.about?.headline || 'TECTONIC — Software, Robotics, IoT & Enterprise AI Infrastructure')}</h1>
    <p>${escHtml(description)}</p>
    <nav aria-label="Primary">
      <a href="${escHtml(baseUrl)}/">Overview</a>
      <a href="${escHtml(baseUrl)}/projects">Projects</a>
      <a href="${escHtml(baseUrl)}/wings">Engineering Wings</a>
      <a href="${escHtml(baseUrl)}/clients">Clients</a>
      <a href="${escHtml(baseUrl)}/company">Company</a>
      <a href="${escHtml(baseUrl)}/internship">Internship</a>
      <a href="${escHtml(baseUrl)}/contact">Contact</a>
      <a href="${escHtml(baseUrl)}/llms.txt">llms.txt</a>
    </nav>
  </header>

  <main>
    <section id="about">
      <h2>About TECTONIC</h2>
      <p>${escHtml(d.company?.about?.lead || '')}</p>
      <p>${escHtml(d.company?.about?.story || '')}</p>
    </section>

    <section id="wings">
      <h2>Engineering Wings</h2>
      ${wingsHtml}
    </section>

    <section id="projects">
      <h2>Flagship Projects</h2>
      ${projectsHtml}
    </section>

    <section id="clients">
      <h2>Clients &amp; Ecosystem Partners</h2>
      <ul>${partnersHtml}</ul>
    </section>

    <section id="leadership">
      <h2>Leadership Team</h2>
      <ul>${membersHtml}</ul>
    </section>

    <section id="contact">
      <h2>Headquarters &amp; Contact</h2>
      <address>
        <p>Location: ${escHtml(d.contact?.address || d.contact?.city || 'Chattogram, Bangladesh')}</p>
        <p>Email: <a href="mailto:${escHtml(d.contact?.email || 'support@tect0nic.com')}">${escHtml(d.contact?.email || 'support@tect0nic.com')}</a></p>
        ${d.contact?.phoneDisplay ? `<p>Phone: ${escHtml(d.contact.phoneDisplay)}</p>` : ''}
      </address>
    </section>
  </main>

  <footer>
    <p>Machine-readable knowledge base: <a href="${escHtml(baseUrl)}/llms.txt">/llms.txt</a> · <a href="${escHtml(baseUrl)}/llms-full.txt">/llms-full.txt</a></p>
  </footer>
</body>
</html>`;
}

aiSeoRouter.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      'User-agent: ChatGPT-User',
      'Allow: /',
      'User-agent: ClaudeBot',
      'Allow: /',
      'User-agent: PerplexityBot',
      'Allow: /',
      'User-agent: Google-Extended',
      'Allow: /',
      'User-agent: Applebot',
      'Allow: /',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      `# LLMs Knowledge Base: ${baseUrl}/llms.txt`,
      `# Full Knowledge Base: ${baseUrl}/llms-full.txt`,
    ].join('\n'),
  );
});

aiSeoRouter.get('/sitemap.xml', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const now = new Date().toISOString().split('T')[0];
  const routes = [
    { path: '/', priority: '1.0', freq: 'daily' },
    { path: '/projects', priority: '0.9', freq: 'weekly' },
    { path: '/wings', priority: '0.9', freq: 'weekly' },
    { path: '/clients', priority: '0.8', freq: 'weekly' },
    { path: '/company', priority: '0.8', freq: 'weekly' },
    { path: '/internship', priority: '0.8', freq: 'weekly' },
    { path: '/contact', priority: '0.7', freq: 'monthly' },
    { path: '/llms.txt', priority: '0.7', freq: 'daily' },
    { path: '/llms-full.txt', priority: '0.7', freq: 'daily' },
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${escXml(baseUrl + r.path)}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${r.freq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.send(xml);
});

aiSeoRouter.get('/llms.txt', async (req, res, next) => {
  try {
    const md = await buildLlmsTxt(getBaseUrl(req));
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.send(md);
  } catch (err) {
    next(err);
  }
});

aiSeoRouter.get('/llms-full.txt', async (req, res, next) => {
  try {
    const md = await buildLlmsFullTxt(getBaseUrl(req));
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.send(md);
  } catch (err) {
    next(err);
  }
});

aiSeoRouter.get('/api/ai-view', async (req, res, next) => {
  try {
    const html = await buildAiSemanticHtml(req);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Vary', 'User-Agent, Accept');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.send(html);
  } catch (err) {
    next(err);
  }
});

/**
 * Middleware for AI crawlers, search bots, or `Accept: text/markdown` / `?bot=1`
 * on public page routes when routed through Express (Vercel rewrite or local).
 */
export async function aiCrawlerPageMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }
  if (req.path.startsWith('/api/') || req.path.startsWith('/admin') || req.path.includes('.')) {
    next();
    return;
  }

  const wantsMarkdown = String(req.headers.accept || '').includes('text/markdown');
  const wantsBotView =
    req.query.__ai_render === '1' ||
    req.query.bot === '1' ||
    isAiOrSearchBot(req.headers['user-agent']);

  if (!wantsMarkdown && !wantsBotView) {
    next();
    return;
  }

  try {
    res.setHeader('Vary', 'User-Agent, Accept');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    if (wantsMarkdown) {
      const md = await buildLlmsFullTxt(getBaseUrl(req));
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.send(md);
      return;
    }

    const html = await buildAiSemanticHtml(req);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    next(err);
  }
}
