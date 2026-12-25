import { renderLayout } from './modules/layout.js';
import { initScrollAnimations } from './modules/animations.js';
import { initSmoothScroll, initNavbarEffects, initMobileMenu, createBackToTop } from './modules/navigation.js';
import { initHeroTypewriter, initNavUnderlines } from './modules/text-effects.js';
import { loadContent } from './modules/markdown-loader.js';
import { initTypewriterTransition } from './modules/transition.js';

const page = document.body.dataset.page || 'home';

function applyPageEffects() {
    if (page === 'home') initHeroTypewriter();

    // Skip scroll-in animations when arriving via a typewriter transition
    // or when reading a long-form essay (where immediate unobstructed text is preferable).
    const viaTransition = Boolean(window.__viaTypewriterTransition);
    if (!viaTransition && page !== 'essay-post') {
        initScrollAnimations();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderLayout();
    initSmoothScroll();
    initNavbarEffects();
    initMobileMenu();
    createBackToTop();
    initNavUnderlines();

    const container = document.getElementById('content');
    if (container) {
        loadContent(container);
        applyPageEffects();
    }

    initTypewriterTransition();
});
