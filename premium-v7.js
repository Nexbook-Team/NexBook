/* ==========================================================================
   NEXBOOK — premium-v7.js  (editorial resource modal decorations)
   Presentation only — observes #unifiedStudyModal renders and decorates.
   ========================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const COL = { sci: '#2563eb', arts: '#c2410c', com: '#047857', bca: '#7c3aed', bba: '#b45309', pg: '#0f172a' };
    const key = (n = '') => { n = n.toLowerCase(); if (/^m\.|master/.test(n)) return 'pg'; if (/b\.c\.a|computer application/.test(n)) return 'bca'; if (/b\.b\.a|business admin/.test(n)) return 'bba'; if (/b\.com|commerce/.test(n)) return 'com'; if (/b\.a\.|arts/.test(n)) return 'arts'; return 'sci'; };
    const tag = (n = '') => (n.match(/^([A-Za-z.]+)/) || [, n])[1].replace(/\.$/, '');
    const ICO = {
        pyq: '<svg class="nb-tab-ico" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
        notes: '<svg class="nb-tab-ico" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
        assignments: '<svg class="nb-tab-ico" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
        practicals: '<svg class="nb-tab-ico" viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5.5 9a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/></svg>',
        other: '<svg class="nb-tab-ico" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>',
    };
    function decorate(modal) {
        return; // superseded by nbm redesign (rendered directly in index.html)
        const shell = modal.firstElementChild; if (!shell || !shell.hasAttribute('onclick')) return;
        // tabs: strip emoji, add icons, mark active
        $$('.modal-header-gradient > div.flex button[onclick^="switchTab"]', shell).forEach((b) => {
            if (b.dataset.nb) return; b.dataset.nb = '1';
            const k = (b.getAttribute('onclick').match(/'(\w+)'/) || [])[1];
            const txt = b.textContent.replace(/[^\w\s&]/g, '').trim();
            b.innerHTML = (ICO[k] || '') + txt;
            if (b.className.includes('bg-white/95')) b.classList.add('nb-tab-on');
        });
        // list rows: numerals + course chips
        $$('.space-y-3 > button[onclick^="selectDegree"], .space-y-3 > button[onclick^="selectSubject"], .space-y-3 > a', shell).forEach((row, i) => {
            if (row.dataset.nb) return; row.dataset.nb = '1';
            const circle = $('.w-12.h-12.rounded-full, .w-10.h-10.rounded-full.bg-\\[\\#F2F2F7\\]', row);
            if (circle) circle.dataset.n = String(i + 1).padStart(2, '0');
            const name = ($('h3, h4', row) || {}).textContent || '';
            const chev = $('svg.text-gray-400', row);
            if (row.getAttribute('onclick') && /selectDegree/.test(row.getAttribute('onclick')) && chev) {
                const k = key(name); const chip = document.createElement('span'); chip.className = 'nb-course-chip'; chip.style.setProperty('--course', COL[k]); chip.innerHTML = `<i></i>${tag(name)}`;
                chev.insertAdjacentElement('beforebegin', chip);
            }
        });
        // footer note
        if (!$('.nb-modal-note', shell)) { const n = document.createElement('span'); n.className = 'nb-modal-note'; n.innerHTML = 'all of it, free<svg viewBox="0 0 54 20"><path d="M3 10h44M40 4l8 6-8 6"/></svg>'; shell.appendChild(n); }
    }
    function watchModal() {
        let modal = $('#unifiedStudyModal');
        const attach = (m) => { decorate(m); new MutationObserver(() => decorate(m)).observe(m, { childList: true, subtree: true }); };
        if (modal) attach(modal);
        new MutationObserver((ms) => { ms.forEach((x) => x.addedNodes.forEach((n) => { if (n.id === 'unifiedStudyModal') attach(n); })); }).observe(document.body, { childList: true });
    }
    // navbar: ink underline follows hovered link (reuses .nb-ink from v5)
    function navInk() {
        const nav = $('#navbarI nav.hidden'); if (!nav) return;
        const ink = $('.nb-ink', nav) || (() => { const i = document.createElement('span'); i.className = 'nb-ink'; nav.appendChild(i); return i; })();
        const items = $$(':scope > a, :scope > div > button', nav);
        items.forEach((a) => { a.addEventListener('mouseenter', () => { const r = a.getBoundingClientRect(), n = nav.getBoundingClientRect(); ink.style.left = `${r.left - n.left + 11}px`; ink.style.width = `${r.width - 22}px`; ink.classList.add('is-on'); }); });
        nav.addEventListener('mouseleave', () => ink.classList.remove('is-on'));
    }
    const run = () => { watchModal(); navInk(); };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run();
})();
/* Synapse card: kicker + ribbon + handwritten voice line */
(function () {
    const run = () => {
        const shell = document.querySelector('.synapse-card-shell'); if (!shell || shell.querySelector('.nb-syn-kick')) return;
        const k = document.createElement('span'); k.className = 'nb-syn-kick'; k.textContent = 'AcademyX · 03 — Synapse AI'; shell.prepend(k);
        const r = document.createElement('span'); r.className = 'nb-syn-ribbon'; shell.appendChild(r);
        const v = shell.querySelector('.nb-voice'); if (v) { [...v.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = 'explains out loud, like a real teacher \u2192'; }); }
    };
    const start = () => { run(); setTimeout(run, 800); setTimeout(run, 2500); };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', start, { once: true }) : start();
})();
/* Synapse card: full-bleed illustration with editorial overlay */
(function () {
    const I = { cap: '<svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>', users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.5a5 5 0 0 1 6 4.5"/></svg>', slides: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>', voice: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>' };
    const run = () => {
        const shell = document.querySelector('.synapse-card-shell'); if (!shell || shell.classList.contains('nb-synimg')) return;
        shell.classList.add('nb-synimg');
        const bg = document.createElement('img'); bg.className = 'nb-synbg'; bg.src = 'images/synapse.avif'; bg.alt = ''; bg.loading = 'lazy'; bg.decoding = 'async'; bg.width = 1536; bg.height = 1024; shell.prepend(bg);
        const ov = document.createElement('div'); ov.className = 'nb-synov';
        ov.innerHTML = `<div class="nb-syn-topbadge">
                <img src="images/Emblem_of_India_with_transparent_background-2.avif" alt="State Emblem of India" />
                <span>National Top 50 · DoT 5G '26 · Govt. of India</span>
            </div>
            <span class="k"><i></i>AcademyX · Synapse AI</span>
            <h3>Synapse, your personal<br>AI <em>classroom.</em><span class="ul"></span></h3>
            <p>7 AI agents that teach, debate and interact in real time.<br>Built with LangGraph · National Level Top 50 Finalist.</p>
            <div class="feats">
                <div><i>${'<svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'}</i><b>7 AI Teachers</b><small>Explains anything,<br>step by step.</small></div>
                <div><i>${'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.5a5 5 0 0 1 6 4.5"/></svg>'}</i><b>AI Students</b><small>Ask back, like a<br>real class.</small></div>
                <div><i>${'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'}</i><b>Auto Slides</b><small>Builds beautiful<br>slides for you.</small></div>
            </div>
            <div class="ctarow">
                <span class="cta">Enter Synapse<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
                <span class="hand"><svg class="curl" viewBox="0 0 60 34"><path d="M4 26c8 6 16 2 18-4 2-5-6-8-8-2-2 7 10 10 22 4 6-3 10-6 16-12M46 8l8 2-4 7" fill="none"/></svg><span class="t">No login needed<br>to <u>look around.</u></span></span>
            </div>`;
        shell.appendChild(ov);
    };
    const start = () => { run(); setTimeout(run, 900); };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', start, { once: true }) : start();
})();
/* Premium install popup: auto-show once after 7s and ONLY after image is loaded */
(function () {
    const KEY = 'nbp-install-dismissed';
    const run = () => {
        const pop = document.getElementById('pwa-install-popup'); if (!pop) return;
        const show = () => {
            pop.style.display = 'flex';
            // The backdrop must never become a page-wide scroll blocker.
            pop.style.pointerEvents = 'none';
            const card = pop.querySelector('.nbp__card');
            if (card) card.style.pointerEvents = 'auto';
            requestAnimationFrame(() => pop.classList.add('nbp-on'));
        };
        const hide = () => { pop.classList.remove('nbp-on'); setTimeout(() => { pop.style.display = 'none'; }, 350); try { localStorage.setItem(KEY, String(Date.now())); } catch {} };
        window.nbpShowInstall = show;
        document.getElementById('pwa-close-btn')?.addEventListener('click', hide);
        pop.addEventListener('click', (e) => { if (e.target === pop) hide(); });
        let installed = false, dismissed = 0;
        try { installed = localStorage.getItem('NEXBOOK-pwa-installed') === 'true' || localStorage.getItem('pwa-installed') === 'true'; dismissed = parseInt(localStorage.getItem(KEY) || '0', 10); } catch {}
        const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
        
        if (!installed && !standalone && Date.now() - dismissed > 86400000 * 3) {
            const whenReady = () => {
                const img = pop.querySelector('.nbp__illus');
                if (!img || (img.complete && img.naturalWidth > 0)) {
                    show();
                } else {
                    let called = false;
                    const trigger = () => {
                        if (!called) {
                            called = true;
                            show();
                        }
                    };
                    img.addEventListener('load', trigger, { once: true });
                    img.addEventListener('error', trigger, { once: true });
                    // Safety fallback: if network is slow/offline, show after 5s max wait
                    setTimeout(trigger, 5000);
                }
            };
            setTimeout(whenReady, 7000);
        }
    };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run();
})();
/* Sidebar dress-up + AcademyX courses-from strip */
(function () {
    const run = () => {
        // menu header: "Menu" → NEXBOOK wordmark
        const h2 = document.querySelector('#mobileMenu .h-16 h2');
        if (h2 && !h2.dataset.nb) { h2.dataset.nb = '1'; h2.innerHTML = 'NE<span class="x">X</span>BOOK'; }
        // relabel Academics → Learning
        document.querySelectorAll('#menu-nav .text-xs.font-semibold').forEach((el) => { if (/academics/i.test(el.textContent)) el.textContent = 'Learning'; });
        // footer: sticky bar below the scrolling nav
        const nav = document.getElementById('menu-nav');
        if (nav && !document.querySelector('#mobileMenu .nb-menu-foot')) {
            const f = document.createElement('div'); f.className = 'nb-menu-foot';
            f.innerHTML = `<svg class="books" viewBox="0 0 60 48" fill="none" stroke="#111110" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="30" width="40" height="9" rx="2" fill="#3b5bd6"/><rect x="12" y="21" width="34" height="9" rx="2" fill="#fff"/><rect x="15" y="12" width="28" height="9" rx="2" fill="#f3cf5c"/><path d="M48 18c3-5 7-7 7-7M48 18c0-4-3-6-3-6" stroke="#5b7050"/></svg>
                <span class="t"><img class="wm" src="images/website hero logo.avif" alt="NEXBOOK"><small>Your campus, your knowledge.</small><em>v2.0 · Help · Privacy</em></span>
                <span class="note">Learn.<br>Share.<br>Grow.</span>`;
            nav.insertAdjacentElement('afterend', f);
        }
        // courses-from logo strip
        const head = document.getElementById('ai-courses-heading');
        if (head && !document.querySelector('.nbx-from') && typeof aiCoursesData !== 'undefined') {
            const seen = new Set(); const logos = [];
            aiCoursesData.forEach((c) => { if (c.logo && !seen.has(c.logo) && logos.length < 6) { seen.add(c.logo); logos.push(`<img src="${c.logo}" alt="${c.provider}" loading="lazy" onerror="this.remove()">`); } });
            if (logos.length) { const strip = document.createElement('div'); strip.className = 'nbx-from'; strip.innerHTML = logos.join(''); head.insertAdjacentElement('afterend', strip); }
        }
    };
    const start = () => { run(); setTimeout(run, 1200); setTimeout(run, 3500); };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', start, { once: true }) : start();
})();
/* Bottom dock labels */
(function () {
    const run = () => {
        document.querySelectorAll('.mobile-nav-item').forEach((it) => {
            if (it.id === 'nex-button-mobile' || it.querySelector('.nb-mlabel')) return;
            const name = it.getAttribute('aria-label') || it.dataset.item || '';
            if (!name) return;
            const s = document.createElement('span'); s.className = 'nb-mlabel'; s.textContent = name.replace(/^\w/, (c) => c.toUpperCase());
            it.appendChild(s);
        });
    };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run();
})();
/* Bottom dock: labels, active-tab glow, expandable in-bar search */
(function () {
    const LBL = { home: 'Home', buy: 'Backpack', search: 'Search', think: 'AcademyX', profile: 'Profile' };
    const run = () => {
        const cont = document.querySelector('.mobile-nav-container'); if (!cont || cont.dataset.nbDock) return;
        cont.dataset.nbDock = '1';
        const items = cont.querySelectorAll('.mobile-nav-item');
        items.forEach((it) => {
            const k = it.dataset.item; const l = it.querySelector('.nb-mlabel');
            if (l && LBL[k]) l.textContent = LBL[k];
        });

        /* active-tab tracking (soft glow via .active) */
        const setActive = (key) => {
            items.forEach((it) => it.classList.toggle('active', it.dataset.item === key));
        };
        const pg = location.pathname.replace(/\/$/, '').split('/').pop() || '';
        const TAB_MAP = { '': 'home', 'index': 'home', 'index.html': 'home', 'buy-books': 'buy', 'buy-books.html': 'buy', 'coat': 'buy', 'coat.html': 'buy', 'about-us': 'home', 'about-us.html': 'home', 'checkportal': 'home', 'checkportal.html': 'home' };
        const initTab = TAB_MAP[pg] || 'home';
        setActive(initTab);
        let lastTab = initTab;

        const ROUTES = { home: '/', buy: '/buy-books', think: 'https://nexbookai.com', profile: null };
        items.forEach((it) => {
            if (it.dataset.item === 'search') return;
            it.addEventListener('click', (e) => {
                const key = it.dataset.item;
                closeSearch();
                if (key === initTab) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
                if (key === 'profile') { e.preventDefault(); const pb = document.getElementById('mobileProfileBtn'); if (pb) pb.click(); lastTab = key; setActive(key); return; }
                if (key === 'think') return;
                const dest = ROUTES[key];
                if (dest && !location.pathname.endsWith(dest) && !location.pathname.endsWith(dest + '.html')) return;
                e.preventDefault();
                lastTab = key; setActive(key);
            });
        });

        /* in-bar search row (hidden until Search is tapped) */
        const nav = cont.querySelector('nav');
        const row = document.createElement('div');
        row.className = 'nb-mnav-search';
        row.innerHTML =
            '<svg class="lens" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>' +
            '<input type="search" placeholder="Search Books, Courses, or Study Material" aria-label="Search" enterkeyhint="search" autocomplete="off">' +
            '<button type="button" aria-label="Go"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg></button>';
        nav.insertAdjacentElement('afterend', row);
        const input = row.querySelector('input');
        const goBtn = row.querySelector('button');
        const toggle = document.getElementById('dockSearchToggle');

        const openSearch = () => {
            cont.classList.add('search-open');
            toggle && toggle.setAttribute('aria-expanded', 'true');
            setActive('search');
            setTimeout(() => input.focus({ preventScroll: true }), 180);
        };
        const closeSearch = () => {
            if (!cont.classList.contains('search-open')) return;
            cont.classList.remove('search-open');
            toggle && toggle.setAttribute('aria-expanded', 'false');
            input.blur();
            setActive(lastTab);
        };
        toggle && toggle.addEventListener('click', () => {
            cont.classList.contains('search-open') ? closeSearch() : openSearch();
        });
        document.addEventListener('click', (e) => {
            if (cont.classList.contains('search-open') && !cont.contains(e.target)) closeSearch();
        });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSearch(); });

        /* submit → drive the AcademyX site search */
        const submit = () => {
            const q = input.value.trim();
            closeSearch();
            const site = document.getElementById('academySearchInput');
            if (site) {
                if (q) {
                    site.value = q;
                    site.dispatchEvent(new Event('input', { bubbles: true }));
                }
                const sect = site.closest('section') || site;
                sect.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                const fallback = document.getElementById('browse-courses');
                fallback && fallback.scrollIntoView({ behavior: 'smooth' });
            }
        };
        goBtn.addEventListener('click', submit);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });

        /* keep the dock above the on-screen keyboard (visual viewport) */
        const vv = window.visualViewport;
        if (vv) {
            let raf = 0;
            const place = () => {
                raf = 0;
                if (!cont.classList.contains('search-open')) { cont.style.bottom = ''; return; }
                const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
                cont.style.bottom = (kb + 10) + 'px';
            };
            const queue = () => { if (!raf) raf = requestAnimationFrame(place); };
            vv.addEventListener('resize', queue);
            vv.addEventListener('scroll', queue);
            input.addEventListener('blur', () => { cont.style.bottom = ''; });
        }
    };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run();
})();
/* Emo hint text + Thinkly welcome block */
(function () {
    const run = () => {
        const hint = document.querySelector('.emo-hint');
        if (hint && !hint.dataset.nbPulse) {
            hint.dataset.nbPulse = '1';
            hint.textContent = 'Need help?';
            const show = () => hint.style.setProperty('opacity', '1', 'important');
            const hide = () => hint.style.setProperty('opacity', '0', 'important');
            // show immediately, hide after 3s, repeat every 5s
            show(); setTimeout(hide, 3000);
            setInterval(() => { show(); setTimeout(hide, 3000); }, 5000);
        }
        // hide small circle button above emo bot
        const pet = document.querySelector('.emo-pet-container');
        if (pet) pet.querySelectorAll('button').forEach(b => { if (!b.classList.contains('emo-bot')) b.style.setProperty('display', 'none', 'important'); });
        const out = document.getElementById('expandedChatOutput');
        if (out && !document.querySelector('.nb-tw')) {
            const w = document.createElement('div'); w.className = 'nb-tw';
            const card = (icon, t, s2, q) => `<button type="button" class="nb-tw__card" data-q="${q}">${icon}<span><b>${t}</b><small>${s2}</small></span></button>`;
            w.innerHTML = `
                <div class="nb-tw__left">
                    <div class="nb-tw__bot"><i><b></b><b></b></i></div>
                    <span class="nb-tw__ask">Ask me anything.</span>
                    <p class="nb-tw__lbl">Today's picks</p>
                    <div class="nb-tw__grid">
                        ${card('<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>', 'Explain Ohm’s law', 'Paste a chapter,<br>get the gist', 'Explain Ohms law simply with an example')}
                        ${card('<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5"/><path d="M15 16l1.5 1.5L19 15"/></svg>', 'Make a quiz', '10 MCQs from<br>any topic', 'Make a 10 question MCQ quiz on any topic I give you')}
                        ${card('<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>', 'Explain a topic', 'Like I’m in<br>first year', 'Explain a topic like I am a first year student')}
                        ${card('<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 9h18M8 14l2 2 4-4"/></svg>', 'Plan my revision', '7-day schedule<br>before exams', 'Plan a 7 day revision schedule before my exams')}
                    </div>
                </div>
                <div class="nb-tw__art"><img src="images/chat.avif" alt="" loading="lazy" decoding="async" width="1024" height="1024"></div>`;
            out.insertAdjacentElement('beforebegin', w);
            w.querySelectorAll('.nb-tw__card').forEach((c) => c.addEventListener('click', () => {
                const inp = document.getElementById('expandedSearchInput');
                if (inp) { inp.value = c.dataset.q; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); }
            }));
        }
    };
    const start = () => { run(); setTimeout(run, 1500); };
    (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', start, { once: true }) : start();
})();

/* ---------- Legal pages inline modal ---------- */
(function () {
    const LEGAL = {
        'terms-and-conditions.html': {
            title: 'Terms & Conditions',
            html: `<h2>Terms of Service &amp; User Agreement</h2>
<p class="lg-meta"><strong>Effective Date:</strong> December 9, 2025 &nbsp;|&nbsp; <strong>Platform:</strong> NexBook (Thinkly AI, NEX AI 2.3 Fusion, and associated services)</p>

<h3>1. Preamble and Acceptance of Terms</h3>
<p>By accessing or using NexBook, you acknowledge that you have read, understood, and agree to be bound by these Terms. If you do not agree, discontinue use immediately.</p>

<h3>2. Disclaimer of Warranties &amp; Limitation of Liability</h3>
<p>TO THE MAXIMUM EXTENT PERMITTED BY LAW, NEXBOOK EXPRESSLY DISCLAIMS ALL LIABILITY FOR ANY LOSS OR DAMAGE ARISING FROM YOUR USE OF THE SERVICE, including academic loss, financial loss, legal or personal loss, and offensive content generated by AI models. The AI models are probabilistic and experimental. NexBook makes no representations regarding accuracy or reliability. The AI is NOT a substitute for professional advice — verify all information independently.</p>

<h3>3. AI Usage Policy</h3>
<p><strong>Prohibited uses:</strong> Illegal activities, deceptive practices (deepfakes, misinformation, academic dishonesty), harmful content (hate speech, NSFW, harassment), and copyright infringement.</p>
<p>You are solely responsible for content you generate. NexBook reserves the right to terminate any account showing misuse without prior notice.</p>
<p><strong>Chatbot disclaimer:</strong> Responses are probabilistic and may be irrelevant, offensive, or inappropriate. The Service is for informational/conversational purposes only — not professional advice. You waive any claims against NexBook arising from chatbot interactions.</p>

<h3>4. System Integrity &amp; Rate Limiting</h3>
<p>High-frequency requests may be classified as spam. NexBook reserves the right to throttle or permanently block access to abusive IPs without explanation or liability.</p>

<h3>5. Third-Party Content &amp; Redirects</h3>
<p>Courses and resources are third-party references (e.g. Class Central). NexBook does not own or manage them and bears no responsibility for pricing errors, certification validity, or content quality. College data links redirect directly to official portals — NexBook is not liable for errors on those sites. For DMCA/copyright removal requests: <a href="mailto:support@nexbook.tech">support@nexbook.tech</a>.</p>

<h3>6. Data Privacy &amp; Security</h3>
<p>Do NOT submit sensitive personal data (passwords, financial details, government IDs) into the AI chatbot. Interaction data may be processed for session persistence per our Privacy Policy. NexBook shall not be liable for unauthorized access to data voluntarily submitted by users.</p>

<h3>7. Modifications &amp; Availability</h3>
<p>NexBook reserves the right to update these Terms at any time without notice. Continued use constitutes acceptance. Services may be paused, modified, or removed at our discretion without liability.</p>

<h3>8. Governing Law &amp; Dispute Resolution</h3>
<p>These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Jaipur, Rajasthan.</p>

<h3>9. Final Acknowledgment</h3>
<p>BY USING NEXBOOK, YOU WAIVE ANY AND ALL CLAIMS AGAINST NEXBOOK, ITS OWNERS, DEVELOPERS, AND AFFILIATES ARISING FROM YOUR USE OF THE PLATFORM.</p>

<p class="lg-contact">Questions? <a href="mailto:contact@nexbook.tech">contact@nexbook.tech</a></p>`
        },
        'privacy-policy.html': {
            title: 'Privacy Policy',
            html: `<h2>Privacy Policy</h2>
<p class="lg-meta"><strong>Last Updated:</strong> December 9, 2025 &nbsp;|&nbsp; Nexbook ("we," "our," or "us")</p>

<h3>1. Information We Collect</h3>
<p><strong>Authentication &amp; Identity (Firebase):</strong> Email address, display name, institutional credentials, and profile image from your federated identity account.</p>
<p><strong>Marketplace &amp; Transactional Data:</strong> Listing metadata (title, author, edition, condition, pricing) and contact details (WhatsApp/phone) voluntarily shared to coordinate handovers.</p>
<p><strong>User-Generated Content:</strong> Posts on NEX Social; text prompts, queries, and PDFs uploaded to Thinkly AI or the AI Quiz Generator.</p>

<h3>2. AI Data Governance</h3>
<p>User inputs to Thinkly AI, AI Quiz Generator, and Image Generator are retained in encrypted storage exclusively for session persistence — so you can retrieve chat history on re-login.</p>
<p><strong>We categorically warrant that:</strong> Individual user data and prompts are never used to train, fine-tune, or parameterize our AI models. We do not manually profile private AI interactions. Your academic queries remain your private intellectual property.</p>

<h3>3. How We Use Information</h3>
<ul>
<li><strong>Service Provisioning:</strong> Authentication, listing management, and access to 5000+ PDFs and course materials.</li>
<li><strong>Operational Execution:</strong> Facilitating offline book handovers between buyers and sellers.</li>
<li><strong>System Administration:</strong> Sending critical updates regarding terms, policy changes, or security patches.</li>
<li><strong>Security Enforcement:</strong> Monitoring for fraud and enforcing community guidelines on NEX Social.</li>
</ul>

<h3>4. Disclosure &amp; Third-Party Integration</h3>
<p><strong>Service Providers:</strong> Google Firebase (authentication, database, analytics); third-party AI APIs (e.g. Pollinations.ai) — inputs are stripped of direct personal identifiers where feasible.</p>
<p><strong>Peer-to-Peer Visibility:</strong> On the Marketplace and NEX Social, your name, profile picture, and contact number are visible to other authenticated users.</p>
<p><strong>Legal Compliance:</strong> We may disclose information if required by law or to protect rights, property, or safety.</p>

<h3>5. Data Security</h3>
<p>We use industry-standard encryption for data in transit and at rest. No digital transmission architecture is infallible; engagement with the Platform constitutes acceptance of inherent digital risk.</p>

<h3>6. Policy for Minors</h3>
<p>The Platform is intended for the collegiate demographic. We do not knowingly collect data from individuals under 13. Any inadvertent collection will be deleted immediately upon verification.</p>

<h3>7. Modifications</h3>
<p>We reserve the right to amend this Privacy Policy at our discretion. Continued use after changes constitutes acceptance.</p>

<h3>8. Contact &amp; Grievance Redressal</h3>
<p><strong>Nexbook Compliance Team</strong><br>Email: <a href="mailto:contact@nexbook.tech">contact@nexbook.tech</a><br>Jurisdiction: Jaipur</p>`
        }
    };

    function openLegal(key) {
        const data = LEGAL[key];
        if (!data) return;
        const existing = document.getElementById('nb-legal-overlay');
        if (existing) existing.remove();
        const el = document.createElement('div');
        el.id = 'nb-legal-overlay';
        el.innerHTML = `<div class="nb-legal-backdrop"></div><div class="nb-legal-sheet" role="dialog" aria-modal="true"><div class="nb-legal-head"><span>${data.title}</span><button class="nb-legal-close" aria-label="Close">&#10005;</button></div><div class="nb-legal-body">${data.html}</div></div>`;
        document.body.appendChild(el);
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
        const close = () => { el.classList.remove('is-open'); setTimeout(() => el.remove(), 280); };
        el.querySelector('.nb-legal-close').onclick = close;
        el.querySelector('.nb-legal-backdrop').onclick = close;
    }

    document.addEventListener('click', function (e) {
        const a = e.target.closest('a[href]');
        if (!a) return;
        const href = a.getAttribute('href');
        if (href === 'terms-and-conditions.html' || href === 'privacy-policy.html') {
            e.preventDefault();
            openLegal(href);
        }
    });

    const style = document.createElement('style');
    style.textContent = `
#nb-legal-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity 0.28s ease;}
#nb-legal-overlay.is-open{opacity:1;}
.nb-legal-backdrop{position:absolute;inset:0;background:rgba(17,17,16,0.45);backdrop-filter:blur(4px);}
.nb-legal-sheet{position:relative;background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:680px;max-height:88vh;display:flex;flex-direction:column;transform:translateY(40px);transition:transform 0.28s cubic-bezier(.22,.61,.36,1);}
#nb-legal-overlay.is-open .nb-legal-sheet{transform:translateY(0);}
.nb-legal-head{display:flex;align-items:center;justify-content:space-between;padding:18px 22px 14px;border-bottom:1px solid rgba(17,17,16,0.09);font:700 1rem/1 var(--font-ui,Inter,system-ui);color:#111110;flex-shrink:0;}
.nb-legal-close{background:none;border:none;font-size:1rem;cursor:pointer;color:#888;padding:4px 8px;border-radius:8px;line-height:1;}
.nb-legal-close:hover{background:#f4f4f4;color:#111;}
.nb-legal-body{overflow-y:auto;padding:22px 22px 32px;scrollbar-width:thin;}
.nb-legal-body h2{font:700 1.35rem/1.2 var(--font-ui,Inter,system-ui);color:#111110;margin:0 0 4px;}
.nb-legal-body h3{font:600 0.95rem/1.2 var(--font-ui,Inter,system-ui);color:#111110;margin:20px 0 6px;}
.nb-legal-body p,.nb-legal-body li{font:400 0.855rem/1.65 var(--font-ui,Inter,system-ui);color:#444;margin:0 0 8px;}
.nb-legal-body ul{padding-left:1.4em;margin:0 0 8px;}
.nb-legal-body a{color:#111110;text-decoration:underline;text-underline-offset:2px;}
.nb-legal-body .lg-meta{font-size:0.78rem;color:#888;margin-bottom:16px;}
.nb-legal-body .lg-contact{margin-top:20px;padding-top:16px;border-top:1px solid rgba(17,17,16,0.09);}
@media(min-width:680px){.nb-legal-sheet{border-radius:20px;margin:auto;align-self:center;max-height:82vh;}}
    `;
    document.head.appendChild(style);
})();
