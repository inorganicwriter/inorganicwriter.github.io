const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let isTransitioning = false;

const PAGE_NAMES = {
    '/': 'Home',
    '/index.html': 'Home',
    '/about.html': 'About',
    '/paper.html': 'Publications',
    '/essays.html': 'Essays',
    '/contact.html': 'Contact',
    '/404.html': 'Not Found',
};

// Never intercept static assets, feeds, or downloadable files
const SKIP_EXT = /\.(pdf|xml|rss|atom|json|txt|tex|jpe?g|png|gif|svg|webp|docx?|xlsx?|zip|tar|gz|rar)$/i;

function normalizePathname(pathname) {
    if (!pathname || pathname === '/index.html') return '/';
    return pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
}

function resolvePageLabel(pathname) {
    const norm = normalizePathname(pathname);
    if (PAGE_NAMES[norm]) return PAGE_NAMES[norm];
    if (norm.startsWith('/essays/')) {
        const slug = norm.replace(/^\/essays\//, '').replace(/\.html$/, '');
        return 'essays/' + (slug.length > 22 ? slug.slice(0, 22) + '…' : slug);
    }
    return norm.replace(/^\//, '').replace(/\.html$/, '') || 'Home';
}

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function typeText(el, text, speed) {
    return new Promise(resolve => {
        let i = 0;
        function step() {
            if (i < text.length) {
                const span = document.createElement('span');
                span.className = 'paper-char';
                span.textContent = text.charAt(i);
                el.appendChild(span);
                i++;
                setTimeout(step, speed);
            } else {
                resolve();
            }
        }
        step();
    });
}

async function performTransition(targetUrl, pathname) {
    isTransitioning = true;
    let overlay = null;

    const safetyNet = setTimeout(() => {
        if (overlay) overlay.remove();
        isTransitioning = false;
    }, 3000);

    try {
        const pageName = resolvePageLabel(pathname);
        const text = '> loading ' + pageName + '...';

        overlay = document.createElement('div');
        overlay.className = 'typewriter-transition';

        const sheet = document.createElement('div');
        sheet.className = 'paper-sheet';

        const bar = document.createElement('div');
        bar.className = 'paper-bar';

        const bodyEl = document.createElement('div');
        bodyEl.className = 'paper-body';

        const line = document.createElement('span');
        line.className = 'paper-typed-text';

        const cursor = document.createElement('span');
        cursor.className = 'paper-cursor';

        bodyEl.appendChild(line);
        bodyEl.appendChild(cursor);
        sheet.appendChild(bar);
        sheet.appendChild(bodyEl);
        overlay.appendChild(sheet);
        document.body.appendChild(overlay);

        requestAnimationFrame(() => {
            overlay.classList.add('active');
            sheet.classList.add('active');
        });

        // Let the paper sheet settle from the platen roller, then strike keys rhythmically
        await wait(320);
        await typeText(line, text, 26);
        await wait(240);

        sheet.classList.add('exit');
        await wait(60);
        overlay.classList.add('solid');
        await wait(200);

        try {
            sessionStorage.setItem('tw-transition', Date.now().toString());
        } catch (e) {}
        clearTimeout(safetyNet);
        window.location.href = targetUrl;
    } catch (err) {
        clearTimeout(safetyNet);
        if (overlay) overlay.remove();
        isTransitioning = false;
        console.error('[transition] failed, falling back', err);
        window.location.href = targetUrl;
    }
}

function shouldIntercept(link, event) {
    if (isTransitioning) return false;
    if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
    ) {
        return false;
    }

    const href = link.getAttribute('href');
    if (!href) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    if (link.classList.contains('pdf-link')) return false;
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
    if (link.origin !== window.location.origin) return false;
    if (SKIP_EXT.test(link.pathname)) return false;

    const currentNorm = normalizePathname(window.location.pathname);
    const targetNorm = normalizePathname(link.pathname);
    if (currentNorm === targetNorm && link.search === window.location.search) {
        return false;
    }

    return true;
}

export function initTypewriterTransition() {
    if (prefersReducedMotion) return;

    document.querySelectorAll('a').forEach(link => {
        if (link.dataset.twBound === 'true') return;
        link.dataset.twBound = 'true';
        link.addEventListener('click', function (e) {
            if (!shouldIntercept(this, e)) return;
            e.preventDefault();
            performTransition(this.href, this.pathname);
        });
    });
}
