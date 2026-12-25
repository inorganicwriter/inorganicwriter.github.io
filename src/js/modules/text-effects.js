import { prepare, layout } from '@chenglou/pretext';

/**
 * 1. Hero Typewriter Effect — Zero-CLS progressive character-by-character reveal.
 *    Waits for the initial page-loader overlay (if active) to lift so the typing
 *    never plays out unseen behind the loading screen.
 */
export function initHeroTypewriter() {
    const home = document.querySelector('#content[data-layout="home"]');
    if (!home) return;

    const nameEl = home.querySelector('.hero-name') || home.querySelector('h1');
    const subtitleEl = home.querySelector('.hero-bio');
    if (!nameEl || !subtitleEl) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    try {
        if (sessionStorage.getItem('tw-hero-played') === '1') return;
        sessionStorage.setItem('tw-hero-played', '1');
    } catch (e) {}

    const nameText = nameEl.textContent;
    const subtitleText = subtitleEl.textContent;

    function wrapCharsHidden(el, text) {
        el.textContent = '';
        el.style.position = 'relative';
        const spans = [];
        for (let i = 0; i < text.length; i++) {
            const sp = document.createElement('span');
            sp.textContent = text.charAt(i);
            sp.style.visibility = 'hidden';
            el.appendChild(sp);
            spans.push(sp);
        }
        return spans;
    }

    const nameSpans = wrapCharsHidden(nameEl, nameText);
    const subSpans = wrapCharsHidden(subtitleEl, subtitleText);

    const cursor = document.createElement('span');
    cursor.className = 'typewriter-cursor';
    cursor.style.position = 'absolute';

    function placeCursorAfter(parentEl, targetSpan) {
        if (cursor.parentNode !== parentEl) {
            parentEl.appendChild(cursor);
        }
        cursor.style.left = targetSpan.offsetLeft + targetSpan.offsetWidth + 'px';
        cursor.style.top = targetSpan.offsetTop + 'px';
    }

    let idx = 0;
    function revealName() {
        if (idx < nameSpans.length) {
            const sp = nameSpans[idx];
            sp.style.visibility = 'visible';
            placeCursorAfter(nameEl, sp);
            idx++;
            setTimeout(revealName, 58);
        } else {
            idx = 0;
            setTimeout(revealSubtitle, 240);
        }
    }

    function revealSubtitle() {
        if (idx < subSpans.length) {
            const sp = subSpans[idx];
            sp.style.visibility = 'visible';
            placeCursorAfter(subtitleEl, sp);
            const ch = subtitleText.charAt(idx);
            idx++;
            const delay = ch === '.' ? 90 : ch === ',' ? 45 : 15;
            setTimeout(revealSubtitle, delay);
        } else {
            setTimeout(() => {
                cursor.style.opacity = '0';
                cursor.style.transition = 'opacity 0.4s ease';
                setTimeout(() => {
                    nameEl.textContent = nameText;
                    subtitleEl.textContent = subtitleText;
                    nameEl.style.position = '';
                    subtitleEl.style.position = '';
                }, 420);
            }, 1400);
        }
    }

    function startTyping() {
        setTimeout(revealName, 220);
    }

    if (window.__pageLoaderActive && document.getElementById('page-loader')) {
        window.addEventListener('page-loader:dismiss', startTyping, { once: true });
    } else {
        startTyping();
    }
}

/**
 * 2. Nav Underline — width measured via pretext
 */
export function initNavUnderlines() {
    const navLinks = document.querySelectorAll('header nav a');
    if (!navLinks.length) return;

    const page = document.body.dataset.page || 'home';

    navLinks.forEach(link => {
        const text = link.textContent.trim();

        if (!link.querySelector('.nav-underline')) {
            const underline = document.createElement('span');
            underline.className = 'nav-underline';
            link.appendChild(underline);
        }

        try {
            const font = window.getComputedStyle(link).font || '15px Georgia';
            const prepared = prepare(text, { font });
            const result = layout(prepared, 1000, 20);
            if (typeof result.width !== 'number') throw new Error('pretext: no width');
            link.style.setProperty('--text-width', result.width + 'px');
        } catch (e) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            ctx.font = window.getComputedStyle(link).font || '15px Georgia';
            link.style.setProperty('--text-width', ctx.measureText(text).width + 'px');
        }

        const href = link.getAttribute('href');
        if (
            (page === 'home' && (href === '/' || href === '/index.html')) ||
            (page === 'essay-post' && href === '/essays.html') ||
            href === `/${page}.html`
        ) {
            link.classList.add('active');
        }
    });
}
