// Ensures shared site chrome (header nav + footer) is present.
// When build-time prerendering has already injected <nav> and <footer>,
// this module avoids duplicating DOM and prevents header layout shifts.

const NAV_ITEMS = [
    { href: '/', key: 'home', label: 'Home' },
    { href: '/about.html', key: 'about', label: 'About' },
    { href: '/paper.html', key: 'paper', label: 'Publications' },
    { href: '/essays.html', key: 'essays', label: 'Essays' },
    { href: '/contact.html', key: 'contact', label: 'Contact' },
];

export function renderLayout() {
    const header = document.getElementById('site-header');
    const footer = document.getElementById('site-footer');
    const page = document.body.dataset.page || 'home';

    if (header && !header.querySelector('nav')) {
        const nav = document.createElement('nav');
        const inner = document.createElement('div');
        const ul = document.createElement('ul');
        NAV_ITEMS.forEach(item => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = item.href;
            a.textContent = item.label;
            if (item.key === page || (item.key === 'essays' && page === 'essay-post')) {
                a.classList.add('active');
            }
            li.appendChild(a);
            ul.appendChild(li);
        });
        inner.appendChild(ul);
        nav.appendChild(inner);
        header.appendChild(nav);
    }

    if (footer && !footer.querySelector('p')) {
        const p = document.createElement('p');
        const year = new Date().getFullYear();
        p.innerHTML =
            '&copy; ' +
            year +
            ' Sirun Li. All rights reserved. <span class="footer-sep">&middot;</span> <a href="/rss.xml" class="footer-rss" target="_blank" rel="noopener">RSS</a>';
        footer.appendChild(p);
    }
}
