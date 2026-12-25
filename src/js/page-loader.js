// Academic typewriter loading animation — runs once per session on initial entry,
// and coordinates cleanly with in-site page transitions and the homepage hero typewriter.
(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function fixScrollPosition() {
        if (!window.location.hash) {
            window.scrollTo(0, 0);
        }
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
    }

    // Check if arriving from an internal typewriter transition.
    // Expose a window flag BEFORE clearing sessionStorage so main.js also sees it.
    try {
        const ts = sessionStorage.getItem('tw-transition');
        if (ts && Date.now() - parseInt(ts, 10) < 5000) {
            window.__viaTypewriterTransition = true;
            sessionStorage.removeItem('tw-transition');
            fixScrollPosition();
            return;
        }
    } catch (e) {}

    if (prefersReducedMotion) {
        fixScrollPosition();
        return;
    }

    // Show the entry loader once per browsing session so refreshes stay smooth.
    try {
        if (sessionStorage.getItem('tw-loaded') === '1') {
            fixScrollPosition();
            return;
        }
        sessionStorage.setItem('tw-loaded', '1');
    } catch (e) {}

    let dismissed = false;
    function hideLoader() {
        if (dismissed) return;
        dismissed = true;
        const loader = document.getElementById('page-loader');
        if (loader) {
            loader.style.opacity = '0';
            loader.style.transition = 'opacity 0.35s ease';
            window.dispatchEvent(new CustomEvent('page-loader:dismiss'));
            setTimeout(() => {
                loader.remove();
            }, 360);
        }
    }

    function createLoader() {
        if (document.getElementById('page-loader')) return;

        window.__pageLoaderActive = true;

        const overlay = document.createElement('div');
        overlay.id = 'page-loader';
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

        const mount = document.body || document.documentElement;
        mount.appendChild(overlay);

        requestAnimationFrame(() => {
            overlay.classList.add('active');
            sheet.classList.add('active');
        });

        const fullText = '> loading inorganicwriter.github.io';
        let charIndex = 0;
        const typingSpeed = 28;

        function typeChar() {
            if (charIndex < fullText.length) {
                const span = document.createElement('span');
                span.className = 'paper-char';
                span.textContent = fullText.charAt(charIndex);
                line.appendChild(span);
                charIndex++;
                setTimeout(typeChar, typingSpeed);
            } else {
                // Let the blinking ribbon-red cursor linger briefly before lifting
                setTimeout(() => {
                    window.__pageLoaderActive = false;
                    hideLoader();
                }, 320);
            }
        }

        // Wait for the paper sheet drop animation (0.42s) to settle before striking keys
        setTimeout(typeChar, 340);
    }

    createLoader();
    fixScrollPosition();

    // Safety fallback so the overlay never gets stuck
    setTimeout(() => {
        window.__pageLoaderActive = false;
        hideLoader();
    }, 2400);
})();
