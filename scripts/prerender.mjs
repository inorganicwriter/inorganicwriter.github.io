import { marked } from 'marked';
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'fs';
import { resolve, basename } from 'path';
import { parseFrontmatter } from '../src/js/modules/frontmatter.js';

const SITE_URL = 'https://inorganicwriter.github.io';
const SITE_AUTHOR = 'Sirun Li';
const DEFAULT_DESCRIPTION =
    'Sirun Li (inorganicwriter) — Undergraduate researcher at Peking University working on MLLM evaluation & interpretability, GeoAI, and urban science.';
const DEFAULT_OG_IMAGE = `${SITE_URL}/images/Sirun_Li.jpg`;

const NAV_ITEMS = [
    { href: '/', key: 'home', label: 'Home' },
    { href: '/about.html', key: 'about', label: 'About' },
    { href: '/paper.html', key: 'paper', label: 'Publications' },
    { href: '/essays.html', key: 'essays', label: 'Essays' },
    { href: '/contact.html', key: 'contact', label: 'Contact' },
];

function escapeHtml(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function stripHtml(html = '') {
    return html
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function renderHeaderHtml(activePage) {
    const items = NAV_ITEMS.map(item => {
        const isActive =
            item.key === activePage ||
            (item.key === 'essays' && activePage === 'essay-post');
        const cls = isActive ? ' class="active"' : '';
        return `<li><a href="${item.href}"${cls}>${item.label}</a></li>`;
    }).join('');
    return `<nav><div><ul>${items}</ul></div></nav>`;
}

function renderFooterHtml() {
    const year = new Date().getFullYear();
    return `<p>&copy; ${year} ${SITE_AUTHOR}. All rights reserved. <span class="footer-sep">&middot;</span> <a href="/rss.xml" class="footer-rss" target="_blank" rel="noopener">RSS</a></p>`;
}

function normalizeAssetUrls(html) {
    return html
        .replace(/(src|href)="(images\/[^"]+)"/g, '$1="/$2"')
        .replace(/(src|href)="(cv\/[^"]+)"/g, '$1="/$2"');
}

function enhanceRenderedHtml(html, layout) {
    let result = normalizeAssetUrls(html);

    if (layout === 'home') {
        const hrIdx = result.indexOf('<hr>');
        if (hrIdx !== -1) {
            const headPart = result.slice(0, hrIdx);
            const bodyPart = result.slice(hrIdx);
            const imgMatch = headPart.match(/<p><img\s+([^>]+)><\/p>/);
            if (imgMatch) {
                const introHtml = headPart
                    .replace(imgMatch[0], '')
                    .replace('<h1>', '<h1 class="hero-name">')
                    .trim();
                result =
                    `<section class="home-hero">` +
                    `<div class="hero-avatar"><img width="180" height="180" fetchpriority="high" ${imgMatch[1]}></div>` +
                    `<div class="home-intro">${introHtml}</div>` +
                    `</section>\n` +
                    bodyPart;
            }
        }
    } else if (layout === 'profile') {
        // 1. Pair portrait + heading + first bio paragraph in a flex row,
        //    letting subsequent bio paragraphs & CV link span full width underneath.
        const firstH1Idx = result.indexOf('<h1>');
        if (firstH1Idx !== -1) {
            const headPart = result.slice(0, firstH1Idx);
            const bodyPart = result.slice(firstH1Idx);
            const heroMatch = headPart.match(
                /^\s*<p><img\s+([^>]+)><\/p>\s*(<h3>[\s\S]*?<\/h3>\s*<p>[\s\S]*?<\/p>)([\s\S]*)$/
            );
            if (heroMatch) {
                const [, imgAttrs, firstIntroHtml, restIntroHtml] = heroMatch;
                result =
                    `<section class="about-hero">` +
                    `<div class="about-avatar"><img width="168" height="168" ${imgAttrs}></div>` +
                    `<div class="about-intro">${firstIntroHtml.trim()}</div>` +
                    `</section>\n` +
                    (restIntroHtml.trim()
                        ? `<div class="about-subintro">${restIntroHtml.trim()}</div>\n`
                        : '') +
                    bodyPart;
            }
        }

        // 2. Structure card headers ("**Title** | Role · Date") and optional link rows inside blockquotes
        result = result.replace(
            /<blockquote>([\s\S]*?)<\/blockquote>/g,
            (_, inner) => {
                let cardInner = inner.replace(
                    /<p><strong>([\s\S]*?)<\/strong>\s*\|\s*([\s\S]*?)<\/p>/,
                    '<div class="card-head"><span class="card-title">$1</span><span class="card-meta">$2</span></div>'
                );
                cardInner = cardInner.replace(
                    /<p>((?:<a [^>]+>[\s\S]*?<\/a>(?:\s*·\s*)?)+)<\/p>/g,
                    '<p class="card-links">$1</p>'
                );
                return `<blockquote class="about-card">${cardInner}</blockquote>`;
            }
        );

        // 3. Wrap two-column timeline rows into exactly two grid children: .tl-date and .tl-content
        result = result.replace(
            /<li><code>([^<]+)<\/code>\s*([\s\S]*?)<\/li>/g,
            '<li class="tl-row"><code class="tl-date">$1</code><div class="tl-content">$2</div></li>'
        );
    } else if (layout === 'essay-post') {
        // Standalone images become semantic <figure> with optional <figcaption>
        result = result.replace(
            /<p><img src="([^"]+)" alt="([^"]*)"(?:\s+title="([^"]*)")?\s*\/?><\/p>/g,
            (_, src, alt, title) => {
                const caption = (title || alt || '').trim();
                const showCaption = caption && !caption.startsWith('_');
                return (
                    `<figure class="essay-figure">` +
                    `<img src="${src}" alt="${escapeHtml(alt.replace(/^_/, ''))}" loading="lazy">` +
                    (showCaption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '') +
                    `</figure>`
                );
            }
        );
    }

    // PDF links
    result = result.replace(
        /<a href="([^"]*\.pdf)"/g,
        '<a class="pdf-link" href="$1" target="_blank" rel="noopener"'
    );

    // External http(s) links open in a new tab cleanly
    result = result.replace(
        /<a href="(https?:\/\/[^"]+)"(?![^>]*target=)/g,
        '<a href="$1" target="_blank" rel="noopener"'
    );

    return result;
}

function estimateReadingMinutes(markdownText) {
    const clean = markdownText
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`[^`]*`/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[#>*_\-~]/g, ' ');
    const cjkMatches = clean.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g);
    const cjkCount = cjkMatches ? cjkMatches.length : 0;
    const nonCjk = clean.replace(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g, ' ');
    const wordMatches = nonCjk.trim().match(/\S+/g);
    const wordCount = wordMatches ? wordMatches.length : 0;
    return Math.max(1, Math.round(cjkCount / 380 + wordCount / 220));
}

function loadEssays({ includeDrafts = false } = {}) {
    const essaysDir = resolve(process.cwd(), 'content/essays');
    if (!existsSync(essaysDir)) return [];

    const files = readdirSync(essaysDir).filter(f => f.endsWith('.md') && !f.startsWith('_'));
    const posts = [];

    for (const file of files) {
        const raw = readFileSync(resolve(essaysDir, file), 'utf8');
        const { data, content } = parseFrontmatter(raw);
        const isDraft = data.draft === true || data.draft === 'true';
        if (isDraft && !includeDrafts) continue;

        const nameNoExt = file.replace(/\.md$/, '');
        const datePrefix = nameNoExt.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
        const fileDate = datePrefix ? datePrefix[1] : null;
        const fileSlug = datePrefix ? datePrefix[2] : nameNoExt;

        const slug = String(data.slug || fileSlug).trim();
        const date = String(data.date || fileDate || '2026-01-01').trim();
        const tag = data.tag ? String(data.tag).trim() : '';
        const summary = data.summary ? String(data.summary).trim() : '';

        let bodyMd = content.trim();
        let title = data.title ? String(data.title).trim() : '';
        const leadingH1 = bodyMd.match(/^#\s+(.+)\n+/);
        if (leadingH1) {
            if (!title) title = leadingH1[1].trim();
            if (leadingH1[1].trim() === title) {
                bodyMd = bodyMd.slice(leadingH1[0].length).trim();
            }
        }
        if (!title) title = slug;

        const readingMinutes = estimateReadingMinutes(bodyMd);
        const renderedHtml = enhanceRenderedHtml(marked.parse(bodyMd), 'essay-post');
        const plainExcerpt = summary || stripHtml(renderedHtml).slice(0, 150);

        posts.push({
            slug,
            title,
            date,
            tag,
            summary,
            excerpt: plainExcerpt,
            isDraft,
            readingMinutes,
            html: renderedHtml,
            urlPath: `/essays/${slug}.html`,
        });
    }

    posts.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.slug.localeCompare(a.slug);
    });

    return posts;
}

const RSS_ICON_SVG =
    '<svg class="rss-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="3.2" cy="12.8" r="1.2" fill="currentColor" stroke="none"/>' +
    '<path d="M2 8.2a5.8 5.8 0 0 1 5.8 5.8"/>' +
    '<path d="M2 3.2a10.8 10.8 0 0 1 10.8 10.8"/>' +
    '</svg>';

function renderEssaysIndexHtml(introHtml, posts) {
    const rssLink =
        `<a href="/rss.xml" class="essays-rss-link" target="_blank" rel="noopener" title="Subscribe via RSS">` +
        `${RSS_ICON_SVG}<span>RSS</span>` +
        `</a>`;

    // Place the subtle RSS link inline with the top<h1> heading if present
    let headerWithRss = introHtml;
    if (headerWithRss.includes('<h1>')) {
        headerWithRss = headerWithRss.replace(
            /<h1>([\s\S]*?)<\/h1>/,
            `<div class="essays-heading-row"><h1>$1</h1>${rssLink}</div>`
        );
    }

    if (posts.length === 0) {
        return (
            headerWithRss +
            `<hr>` +
            `<p class="essays-empty">Notes in preparation.</p>`
        );
    }

    const tags = [...new Set(posts.map(p => p.tag).filter(Boolean))];
    const toolbar =
        tags.length > 1
            ? `<div class="essays-toolbar">` +
              `<div class="essays-tags" role="tablist" aria-label="Filter essays by topic">` +
              `<button type="button" class="essay-tag-btn active" data-tag="all">All <span class="tag-count">${posts.length}</span></button>` +
              tags
                  .map(t => {
                      const count = posts.filter(p => p.tag === t).length;
                      return `<button type="button" class="essay-tag-btn" data-tag="${escapeHtml(t)}">${escapeHtml(t)} <span class="tag-count">${count}</span></button>`;
                  })
                  .join('') +
              `</div>` +
              `</div>`
            : `<hr>`;

    const byYear = new Map();
    for (const post of posts) {
        const year = post.date.slice(0, 4) || 'Notes';
        if (!byYear.has(year)) byYear.set(year, []);
        byYear.get(year).push(post);
    }

    let listHtml = '<div class="essays-archive">';
    for (const [year, items] of byYear.entries()) {
        listHtml += `<section class="essays-year-group" data-year="${escapeHtml(year)}">`;
        listHtml += `<h2 class="essays-year">${escapeHtml(year)}</h2>`;
        listHtml += `<ul class="essays-list">`;
        for (const post of items) {
            const monthDay = post.date.length >= 10 ? post.date.slice(5).replace('-', '.') : post.date;
            listHtml += `<li class="essay-item" data-tag="${escapeHtml(post.tag)}">`;
            listHtml += `<div class="essay-item-row">`;
            listHtml += `<time class="essay-item-date" datetime="${escapeHtml(post.date)}">${escapeHtml(monthDay)}</time>`;
            listHtml += `<a class="essay-item-title" href="${post.urlPath}">${escapeHtml(post.title)}</a>`;
            if (post.isDraft) {
                listHtml += ` <span class="essay-draft-badge">DRAFT</span>`;
            }
            if (post.tag) {
                listHtml += ` <span class="essay-item-tag">${escapeHtml(post.tag)}</span>`;
            }
            listHtml += `</div>`;
            if (post.summary) {
                listHtml += `<p class="essay-item-summary">${escapeHtml(post.summary)}</p>`;
            }
            listHtml += `</li>`;
        }
        listHtml += `</ul></section>`;
    }
    listHtml += '</div>';

    return headerWithRss + toolbar + listHtml;
}

function renderEssayArticleHtml(post, newerPost, olderPost) {
    const formattedDate = post.date.replace(/-/g, '.');
    const tagPart = post.tag
        ? `<span class="meta-sep">&middot;</span><span class="essay-meta-tag">${escapeHtml(post.tag)}</span>`
        : '';
    const draftBadge = post.isDraft ? ` <span class="essay-draft-badge">DRAFT</span>` : '';

    const newerHtml = newerPost
        ? `<a class="essay-adj-link prev" href="${newerPost.urlPath}"><span class="adj-label">&larr; Newer</span><span class="adj-title">${escapeHtml(newerPost.title)}</span></a>`
        : `<span></span>`;
    const olderHtml = olderPost
        ? `<a class="essay-adj-link next" href="${olderPost.urlPath}"><span class="adj-label">Older &rarr;</span><span class="adj-title">${escapeHtml(olderPost.title)}</span></a>`
        : `<span></span>`;

    return (
        `<article class="essay-article">` +
        `<nav class="essay-back-top" aria-label="Breadcrumb"><a href="/essays.html">&larr; Essays</a></nav>` +
        `<header class="essay-header">` +
        `<h1 class="essay-title">${escapeHtml(post.title)}${draftBadge}</h1>` +
        `<div class="essay-meta">` +
        `<time datetime="${escapeHtml(post.date)}">${escapeHtml(formattedDate)}</time>` +
        tagPart +
        `<span class="meta-sep">&middot;</span><span>${post.readingMinutes} min read</span>` +
        `</div>` +
        `</header>` +
        `<div class="essay-body">${post.html}</div>` +
        `<div class="essay-endmark" aria-hidden="true">&#8718;</div>` +
        `<footer class="essay-footer">` +
        `<div class="essay-adjacent">${newerHtml}${olderHtml}</div>` +
        `<div class="essay-footer-links">` +
        `<a href="/essays.html">&larr; Back to Essays</a>` +
        `<a href="/rss.xml" target="_blank" rel="noopener">Subscribe via RSS</a>` +
        `</div>` +
        `</footer>` +
        `</article>`
    );
}

function injectHeadMeta(html, { title, description, canonicalPath, ogType = 'website' }) {
    const cleanTitle = escapeHtml(title || `${SITE_AUTHOR} - Peking University`);
    const cleanDesc = escapeHtml(description || DEFAULT_DESCRIPTION);
    const canonicalUrl = `${SITE_URL}${canonicalPath || '/'}`;

    const metaBlock =
        `<meta name="description" content="${cleanDesc}">\n` +
        `    <link rel="canonical" href="${canonicalUrl}">\n` +
        `    <meta property="og:title" content="${cleanTitle}">\n` +
        `    <meta property="og:description" content="${cleanDesc}">\n` +
        `    <meta property="og:type" content="${ogType}">\n` +
        `    <meta property="og:url" content="${canonicalUrl}">\n` +
        `    <meta property="og:image" content="${DEFAULT_OG_IMAGE}">\n` +
        `    <meta name="twitter:card" content="summary">\n` +
        `    <meta name="twitter:title" content="${cleanTitle}">\n` +
        `    <meta name="twitter:description" content="${cleanDesc}">`;

    let result = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${cleanTitle}</title>`);
    // Replace previous injected block if stamping from an already-transformed shell
    if (result.includes('<!-- seo-meta-start -->')) {
        result = result.replace(
            /<!-- seo-meta-start -->[\s\S]*?<!-- seo-meta-end -->/,
            `<!-- seo-meta-start -->\n    ${metaBlock}\n    <!-- seo-meta-end -->`
        );
    } else {
        result = result.replace(
            '</head>',
            `    <!-- seo-meta-start -->\n    ${metaBlock}\n    <!-- seo-meta-end -->\n</head>`
        );
    }
    return result;
}

function injectChromeAndMain(html, { pageKey, layout, renderedMain }) {
    let result = html
        .replace(/<body[^>]*>/, `<body data-page="${pageKey}">`)
        .replace(
            /<header id="site-header">[\s\S]*?<\/header>/,
            `<header id="site-header">${renderHeaderHtml(pageKey)}</header>`
        )
        .replace(
            /<footer id="site-footer">[\s\S]*?<\/footer>/,
            `<footer id="site-footer">${renderFooterHtml()}</footer>`
        )
        .replace(
            /<main id="content"[^>]*>[\s\S]*?<\/main>/,
            `<main id="content" class="markdown-body markdown-ready" data-layout="${layout || ''}" data-prerendered="true">${renderedMain}</main>`
        );

    if ((layout === 'home' || layout === 'profile') && !result.includes('id="avatar-fade-style"')) {
        const critical =
            '<style id="avatar-fade-style">' +
            '#content .hero-avatar img,#content .profile-avatar img,#content .about-avatar img{opacity:0;transition:opacity .45s ease}' +
            '</style>' +
            '<noscript><style>#content img{opacity:1!important}</style></noscript>';
        result = result.replace('</head>', `    ${critical}\n</head>`);
    }

    return result;
}

function toRfc822Date(dateStr) {
    const parsed = new Date(`${dateStr}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return new Date().toUTCString();
    return parsed.toUTCString();
}

function absolutizeHtmlUrls(html) {
    return html.replace(/(src|href)="\/([^"]*)"/g, `$1="${SITE_URL}/$2"`);
}

function buildRssXml(posts) {
    const lastBuildDate = posts.length > 0 ? toRfc822Date(posts[0].date) : new Date().toUTCString();
    const itemsXml = posts
        .map(post => {
            const link = `${SITE_URL}${post.urlPath}`;
            const fullHtml = absolutizeHtmlUrls(post.html).replace(/]]>/g, ']]]]><![CDATA[>');
            const categoryXml = post.tag ? `\n      <category>${escapeHtml(post.tag)}</category>` : '';
            return (
                `    <item>\n` +
                `      <title>${escapeHtml(post.title)}</title>\n` +
                `      <link>${link}</link>\n` +
                `      <guid isPermaLink="true">${link}</guid>\n` +
                `      <pubDate>${toRfc822Date(post.date)}</pubDate>${categoryXml}\n` +
                `      <description>${escapeHtml(post.excerpt)}</description>\n` +
                `      <content:encoded><![CDATA[${fullHtml}]]></content:encoded>\n` +
                `    </item>`
            );
        })
        .join('\n');

    return (
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n` +
        `  <channel>\n` +
        `    <title>${SITE_AUTHOR} — Essays</title>\n` +
        `    <link>${SITE_URL}/essays.html</link>\n` +
        `    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />\n` +
        `    <description>Essays, research notes, and reflections by ${SITE_AUTHOR} (inorganicwriter).</description>\n` +
        `    <language>zh-CN</language>\n` +
        `    <lastBuildDate>${lastBuildDate}</lastBuildDate>\n` +
        `${itemsXml}\n` +
        `  </channel>\n` +
        `</rss>\n`
    );
}

export function prerenderPlugin() {
    let isDev = false;
    let outDir = 'dist';

    return {
        name: 'prerender-markdown-and-essays',
        configResolved(config) {
            isDev = config.command === 'serve';
            outDir = resolve(config.root, config.build.outDir);
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx) {
                // Dev virtual essay post route tagged by configureServer middleware
                const slugMatch = html.match(/data-essay-slug="([^"]+)"/);
                if (slugMatch) {
                    const slug = slugMatch[1];
                    const posts = loadEssays({ includeDrafts: isDev });
                    const idx = posts.findIndex(p => p.slug === slug);
                    if (idx === -1) return html;
                    const post = posts[idx];
                    const newer = idx > 0 ? posts[idx - 1] : null;
                    const older = idx < posts.length - 1 ? posts[idx + 1] : null;
                    const articleHtml = renderEssayArticleHtml(post, newer, older);

                    let out = injectChromeAndMain(html, {
                        pageKey: 'essay-post',
                        layout: 'essay-post',
                        renderedMain: articleHtml,
                    });
                    out = injectHeadMeta(out, {
                        title: `${post.title} — ${SITE_AUTHOR}`,
                        description: post.excerpt,
                        canonicalPath: post.urlPath,
                        ogType: 'article',
                    });
                    return out;
                }

                const htmlName = basename(ctx.path);
                const pageName = htmlName === 'index.html' ? 'home' : htmlName.replace('.html', '');
                const mdPath = resolve(process.cwd(), 'content', pageName + '.md');
                if (!existsSync(mdPath)) return html;

                const raw = readFileSync(mdPath, 'utf8');
                const { data, content } = parseFrontmatter(raw);
                let rendered = enhanceRenderedHtml(marked.parse(content), data.layout);

                if (pageName === 'essays') {
                    const posts = loadEssays({ includeDrafts: isDev });
                    rendered = renderEssaysIndexHtml(rendered, posts);
                }

                const canonicalPath = htmlName === 'index.html' ? '/' : `/${htmlName}`;
                const description = data.description || DEFAULT_DESCRIPTION;

                let result = injectChromeAndMain(html, {
                    pageKey: pageName,
                    layout: data.layout || pageName,
                    renderedMain: rendered,
                });
                result = injectHeadMeta(result, {
                    title: data.title || `${SITE_AUTHOR} - Peking University`,
                    description,
                    canonicalPath,
                    ogType: 'website',
                });

                return result;
            },
        },
        closeBundle() {
            if (isDev) return;

            const shellPath = resolve(outDir, 'essays.html');
            const posts = loadEssays({ includeDrafts: false });

            if (existsSync(shellPath)) {
                const compiledShell = readFileSync(shellPath, 'utf8');
                const outEssaysDir = resolve(outDir, 'essays');
                mkdirSync(outEssaysDir, { recursive: true });

                posts.forEach((post, idx) => {
                    const newer = idx > 0 ? posts[idx - 1] : null;
                    const older = idx < posts.length - 1 ? posts[idx + 1] : null;
                    const articleHtml = renderEssayArticleHtml(post, newer, older);

                    let pageHtml = injectChromeAndMain(compiledShell, {
                        pageKey: 'essay-post',
                        layout: 'essay-post',
                        renderedMain: articleHtml,
                    });
                    pageHtml = injectHeadMeta(pageHtml, {
                        title: `${post.title} — ${SITE_AUTHOR}`,
                        description: post.excerpt,
                        canonicalPath: post.urlPath,
                        ogType: 'article',
                    });

                    writeFileSync(resolve(outEssaysDir, `${post.slug}.html`), pageHtml, 'utf8');
                });
            }

            // Emit RSS 2.0 feed
            const rssXml = buildRssXml(posts);
            writeFileSync(resolve(outDir, 'rss.xml'), rssXml, 'utf8');
        },
        configureServer(server) {
            const contentDir = resolve(process.cwd(), 'content');
            server.watcher.add(contentDir);
            const triggerReload = file => {
                if (file.endsWith('.md') && file.includes('content')) {
                    server.ws.send({ type: 'full-reload' });
                }
            };
            server.watcher.on('change', triggerReload);
            server.watcher.on('add', triggerReload);
            server.watcher.on('unlink', triggerReload);

            server.middlewares.use(async (req, res, next) => {
                if (!req.url) return next();
                const pathname = decodeURIComponent(req.url.split('?')[0]);

                if (pathname === '/rss.xml') {
                    const posts = loadEssays({ includeDrafts: false });
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
                    res.end(buildRssXml(posts));
                    return;
                }

                const essayMatch = pathname.match(/^\/essays\/([^/]+?)(?:\.html)?$/);
                if (essayMatch) {
                    const slug = essayMatch[1];
                    const posts = loadEssays({ includeDrafts: true });
                    const exists = posts.some(p => p.slug === slug);
                    if (!exists) return next();

                    const shell = readFileSync(resolve(process.cwd(), 'essays.html'), 'utf8');
                    const tagged = shell.replace(
                        '<body data-page="essays">',
                        `<body data-page="essay-post" data-essay-slug="${escapeHtml(slug)}">`
                    );
                    const transformed = await server.transformIndexHtml(pathname, tagged);
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'text/html; charset=utf-8');
                    res.end(transformed);
                    return;
                }

                next();
            });
        },
    };
}
