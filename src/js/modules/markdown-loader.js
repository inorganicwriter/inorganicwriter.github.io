// Enhances pre-rendered Markdown DOM with semantic layout hooks, PDF link icons,
// smooth avatar fade-in, and interactive tag filtering on the Essays archive page.

function enhanceSemanticClasses(container, layout) {
    if (layout === 'home') {
        const firstP = container.querySelector('p:first-child');
        if (firstP && firstP.querySelector('img')) firstP.classList.add('hero-avatar');
        const h1 = container.querySelector('h1');
        if (h1) {
            h1.classList.add('hero-name');
            const aka = h1.nextElementSibling;
            if (aka && aka.tagName === 'P') aka.classList.add('hero-tagline');
            const bio = aka && aka.nextElementSibling;
            if (bio && bio.tagName === 'P') bio.classList.add('hero-bio');
            const links = bio && bio.nextElementSibling;
            if (links && links.tagName === 'P') links.classList.add('hero-links');
        }
    } else if (layout === 'profile') {
        const firstP = container.querySelector('p:first-child');
        if (firstP && firstP.querySelector('img')) firstP.classList.add('profile-avatar');
    } else if (layout === 'papers') {
        container.querySelectorAll('h3').forEach(h3 => {
            const meta = h3.nextElementSibling;
            if (meta && meta.tagName === 'P') meta.classList.add('paper-meta');
            const detail = meta && meta.nextElementSibling;
            if (detail && detail.tagName === 'P') detail.classList.add('paper-detail');
            const links = detail && detail.nextElementSibling;
            if (links && links.tagName === 'P') links.classList.add('paper-links');
        });
    }
}

function stylePdfLinks(container) {
    container.querySelectorAll('a[href$=".pdf"]').forEach(a => {
        a.classList.add('pdf-link');
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
        if (!a.querySelector('.pdf-icon')) {
            const icon = document.createElement('span');
            icon.className = 'pdf-icon';
            icon.setAttribute('aria-hidden', 'true');
            a.insertBefore(icon, a.firstChild);
        }
    });
}

function fadeInImages(container) {
    container.querySelectorAll('.hero-avatar img, .profile-avatar img, .about-avatar img').forEach(img => {
        if (img.complete && img.naturalWidth > 0) {
            requestAnimationFrame(() => {
                img.style.opacity = '1';
            });
        } else {
            img.addEventListener('load', () => { img.style.opacity = '1'; }, { once: true });
            img.addEventListener('error', () => { img.style.opacity = '1'; }, { once: true });
        }
    });
}

function initEssaysFilter(container) {
    const buttons = container.querySelectorAll('.essay-tag-btn');
    if (!buttons.length) return;

    const items = container.querySelectorAll('.essay-item');
    const yearGroups = container.querySelectorAll('.essays-year-group');

    function applyFilter(selectedTag) {
        buttons.forEach(btn => {
            const active = btn.dataset.tag === selectedTag;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        items.forEach(item => {
            const match = selectedTag === 'all' || item.dataset.tag === selectedTag;
            item.hidden = !match;
        });

        yearGroups.forEach(group => {
            const hasVisible = Array.from(group.querySelectorAll('.essay-item')).some(el => !el.hidden);
            group.hidden = !hasVisible;
        });
    }

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            applyFilter(btn.dataset.tag || 'all');
        });
    });

    // Support optional ?tag=... query parameter
    const urlTag = new URLSearchParams(window.location.search).get('tag');
    if (urlTag && Array.from(buttons).some(b => b.dataset.tag === urlTag)) {
        applyFilter(urlTag);
    }
}

export function loadContent(container) {
    const layout = container.dataset.layout || null;
    enhanceSemanticClasses(container, layout);
    stylePdfLinks(container);
    fadeInImages(container);
    if (layout === 'essays') {
        initEssaysFilter(container);
    }
    return { layout };
}
