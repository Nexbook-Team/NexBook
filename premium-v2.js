/* ==========================================================================
   NEXBOOK — premium-v2.js
   Illustrations, motion & signature details. Presentation only — never
   touches Firebase, never changes existing IDs or handlers.
   ========================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const isMobile = () => innerWidth < 768;
    const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
    const onReady = (fn) => (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
    const whenVisible = (node, fn, margin = '0px 0px -10% 0px') => {
        if (!('IntersectionObserver' in window) || document.hidden) { fn(); return; }
        const io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin, threshold: 0.2 });
        io.observe(node);
    };
    // Re-run a setup whenever a container gets new children (JS-rendered grids)
    const watch = (target, fn, opts = { childList: true, subtree: true }) => {
        if (!target) return;
        let t; const run = () => { clearTimeout(t); t = setTimeout(fn, 60); };
        new MutationObserver(run).observe(target, opts); run();
    };

    /* ---------- Course colour system ---------- */
    const courseKey = (name = '') => {
        const n = name.toLowerCase();
        if (/^m\.|master/.test(n)) return 'pg';
        if (/b\.c\.a|computer application/.test(n)) return 'bca';
        if (/b\.b\.a|business admin/.test(n)) return 'bba';
        if (/b\.com|commerce/.test(n)) return 'com';
        if (/b\.a\.|arts/.test(n)) return 'arts';
        return 'sci';
    };
    const courseTag = (name = '') => (name.match(/\(([^)]+)\)/) || [, name])[1].replace(/Honours\/Major Subjects|Honours/gi, 'Hons').trim();
    const spineLabels = {
        sci: ['Physics', 'Chemistry', 'Maths', 'Zoology', 'Botany'], arts: ['History', 'English', 'Hindi', 'Pol. Sci', 'Socio'],
        com: ['ABST', 'EAFM', 'BADM', 'Accounts', 'Law'], bca: ['C / C++', 'Java', 'DBMS', 'Web', 'OS'],
        bba: ['HR', 'Finance', 'Marketing', 'Law', 'Econ'], pg: ['Thesis', 'Research', 'Papers', 'Stats', 'Theory'],
    };

    /* ---------- 1. Buy Books tiles → book-spine shelves ---------- */
    function decorateMajors() {
        $$('.course-major-item').forEach((item) => {
            if (item.dataset.nbShelf) return; item.dataset.nbShelf = '1';
            const name = item.dataset.major || item.querySelector('h3')?.textContent || '';
            const key = courseKey(name); item.dataset.course = key;
            const card = item.firstElementChild; if (!card) return;
            const shelf = el('div', 'nb-shelf');
            spineLabels[key].forEach((l, i) => { const s = el('div', 'nb-spine'); s.style.setProperty('--course', `var(--c-${key})`); s.style.filter += i % 2 ? ' hue-rotate(-12deg)' : ' hue-rotate(10deg)'; s.appendChild(el('span', null, l)); shelf.appendChild(s); });
            card.insertBefore(shelf, card.querySelector('.absolute.bg-black\\/40') || null);
            card.appendChild(el('span', 'nb-course-tag', courseTag(name)));
            item.addEventListener('click', () => { const m = $('#courseModal'); if (m) m.dataset.course = key; });
        });
    }

    /* ---------- 2. Ghost numbers + abstract shapes per section ---------- */
    function sectionMarks() {
        const map = [
            ['#browse-courses', '01', 'circle'], ['#college-essentials', '02', null], ['#academy-x', '03', 'ring'],
            ['#study-material', '04', 'square'], ['#free-books', '05', null], ['#gamification', '06', null], ['#how-it-works', '07', null],
        ];
        map.forEach(([sel, n, shape]) => {
            const s = $(sel); if (!s || s.querySelector('.nb-ghost')) return;
            s.prepend(el('span', 'nb-ghost', n));
            if (shape) s.prepend(el('span', `nb-shape nb-shape--${shape}`));
        });
    }

    /* ---------- 3. Live campus ticker (built from real catalogue data) ---------- */
    function ticker() {
        return; // Disabled in favor of unified prestige marquee #marquee-section
        const hero = $('#top'); if (!hero || $('.nb-ticker')) return;
        const data = (typeof courseData !== 'undefined') ? courseData : (window.courseData || {}); const items = [];
        const kinds = ['PYQs &amp; notes', 'Past papers', 'Notes &amp; syllabus', 'Solved PYQs', 'Assignments', 'Practicals'];
        let k = 0;
        Object.entries(data).forEach(([major, d]) => {
            const tag = courseTag(major);
            Object.values(d.groups || {}).flat().slice(0, 3).forEach((sub) => {
                items.push(`<i class="nb-ticker__dot"></i><b>${tag}</b> ${sub.replace(/\s*\(.*?\)/g, '')} <span>${kinds[k++ % kinds.length]}</span>`);
            });
        });
        const googleItem = '<svg style="width:12px;height:12px;vertical-align:-1px;display:inline-block;margin-right:5px;" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg><b>Google for Startups</b> <span>Immersion India \'26 Cohort</span>';
        const dotItem = '<img src="images/Emblem_of_India_with_transparent_background-2.avif" alt="" style="height:14px;width:auto;vertical-align:-2px;display:inline-block;margin-right:5px;" /><b>DoT 5G \'26</b> <span>National Top 50 · Govt. of India</span>';
        const extras = [
            googleItem,
            dotItem,
            '<i class="nb-ticker__dot"></i><b>Free books</b> <span>hand delivery on campus</span>',
            '<i class="nb-ticker__dot"></i><b>AcademyX</b> <span>2,50,000+ free courses</span>',
            '<i class="nb-ticker__dot"></i><b>Thinkly AI</b> <span>summarise · quiz · explain</span>',
            '<i class="nb-ticker__dot"></i><b>Sell a book</b> <span>listed in under a minute</span>',
            '<i class="nb-ticker__dot"></i><b>NEXBOOK</b> <span>44,000+ active students</span>',
            '<i class="nb-ticker__dot"></i><b>Study material</b> <span>PYQs &amp; notes for every subject</span>',
            '<i class="nb-ticker__dot"></i><b>Buy books</b> <span>seniors\' books, half the price</span>',
            '<i class="nb-ticker__dot"></i><b>Join groups</b> <span>connect with your batch</span>',
            '<i class="nb-ticker__dot"></i><b>Leaderboard</b> <span>top contributors this week</span>',
        ];
        const featured = [googleItem, dotItem];
        const remaining = (items.length ? items : []).concat(extras).slice(0, 24);
        const list = featured.concat(remaining);
        const html = list.map((t) => `<span class="nb-ticker__item">${t}</span>`).join('<i class="nb-ticker__sep"></i>');
        const wrap = el('div', 'nb-ticker', `<span class="nb-ticker__live"><i class="nb-ticker__pulse"></i>Live</span><div class="nb-ticker__track">${html}${html}</div>`);
        wrap.setAttribute('aria-hidden', 'true'); hero.insertAdjacentElement('afterend', wrap);
    }

    /* ---------- 4. Magnetic buttons + haptic press + overscroll stretch ---------- */
    function magnetic() {
        if (!finePointer || reduceMotion) return;
        $$('#top a.button-animation > button, #top #sellBookBtnHero, .nav-cta, .view-toggle-btn, #claim-now-btn').forEach((b) => {
            b.classList.add('nb-magnet');
            const host = b.closest('a') || b;
            host.addEventListener('mousemove', (e) => { const r = b.getBoundingClientRect(); const dx = (e.clientX - (r.left + r.width / 2)) / r.width; const dy = (e.clientY - (r.top + r.height / 2)) / r.height; b.style.transform = `translate(${dx * 10}px, ${dy * 8}px)`; });
            host.addEventListener('mouseleave', () => { b.style.transform = ''; });
        });
    }
    function haptic() {
        const sel = '.course-major-item, .course-card, .card-apple-platform, #universities-grid > a, .subject-item, #study-material-grid > button, .glass-card, .freebook-action-btn';
        document.addEventListener('pointerdown', (e) => { const c = e.target.closest(sel); if (!c) return; c.classList.add('nb-press', 'is-pressed'); }, { passive: true });
        const up = (e) => $$('.nb-press.is-pressed').forEach((c) => c.classList.remove('is-pressed'));
        document.addEventListener('pointerup', up, { passive: true }); document.addEventListener('pointercancel', up, { passive: true });
    }
    function overscroll() {
        if (reduceMotion) return; const root = document.documentElement; let startY = 0, active = false;
        const set = (d) => { root.classList.add('nb-overscroll'); root.style.setProperty('--nb-stretch', (1 + Math.min(d / 900, 0.09)).toFixed(3)); };
        const reset = () => { root.style.setProperty('--nb-stretch', '1'); setTimeout(() => root.classList.remove('nb-overscroll'), 450); active = false; };
        addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
        addEventListener('touchmove', (e) => { const d = e.touches[0].clientY - startY; if (scrollY <= 0 && d > 6) { active = true; set(d); } }, { passive: true });
        addEventListener('touchend', () => { if (active) reset(); }, { passive: true });
    }

    /* ---------- 5. Custom cursor (desktop) ---------- */
    function cursor() {
        if (!finePointer || innerWidth < 1024 || reduceMotion) return;
        const root = document.documentElement; root.classList.add('nb-cursor');
        const c = el('div', 'nb-cur'); document.body.appendChild(c); let x = 0, y = 0, tx = 0, ty = 0, raf;
        const loop = () => { x += (tx - x) * 0.35; y += (ty - y) * 0.35; c.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; raf = requestAnimationFrame(loop); };
        addEventListener('mousemove', (e) => {
            tx = e.clientX; ty = e.clientY; if (!raf) loop(); c.classList.add('is-on');
            const t = e.target;
            const card = t.closest('.course-major-item, .course-card, .card-apple-platform, #universities-grid > a, .subject-item, #study-material-grid > button, .glass-card, .freebook-action-btn, [id^="top-3-section-NEXBOOK"] .grid > div');
            const link = !card && t.closest('a, button, [role="button"], .cursor-pointer, label');
            const text = !card && !link && t.closest('input, textarea, [contenteditable], p, h1, h2, h3, li, span');
            c.classList.toggle('is-card', !!card); c.classList.toggle('is-link', !!link); c.classList.toggle('is-text', !!text && !link);
            c.dataset.label = card ? 'Open' : link ? '→' : '';
        }, { passive: true });
        document.addEventListener('mouseleave', () => c.classList.add('is-hidden')); document.addEventListener('mouseenter', () => c.classList.remove('is-hidden'));
    }

    /* ---------- 6. Count-up (leaderboard scores, ₹ prices) ---------- */
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);
    function countUp(node, target, { prefix = '', suffix = '', dur = 1400, locale = 'en-IN' } = {}) {
        if (node.dataset.nbCounted || reduceMotion) return; node.dataset.nbCounted = '1';
        const start = performance.now();
        const tick = (now) => { const p = Math.min(1, (now - start) / dur); node.textContent = prefix + Math.round(target * easeOut(p)).toLocaleString(locale) + suffix; if (p < 1) requestAnimationFrame(tick); };
        node.textContent = prefix + '0' + suffix; requestAnimationFrame(tick);
    }
    function counters() {
        $$('.counter-val-NEXBOOK[data-target]').forEach((n) => whenVisible(n, () => countUp(n, parseInt(n.dataset.target, 10) || 0)));
        const modal = $('#courseModal');
        watch(modal, () => $$('.font-roboto.text-4xl', modal).forEach((p) => { const v = parseInt(p.textContent.replace(/[^\d]/g, ''), 10); if (v) countUp(p, v, { prefix: '₹', dur: 900 }); }));
    }

    /* ---------- 7. Study tiles: glyphs + paper-stack illustration ---------- */
    const paperStack = `<svg viewBox="0 0 360 120" fill="none" stroke="#111110" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <g opacity=".9"><rect x="110" y="38" width="130" height="72" rx="4" fill="#fff"/><rect x="118" y="30" width="130" height="72" rx="4" fill="#fff"/><rect x="126" y="22" width="130" height="72" rx="4" fill="#fff"/>
        <path d="M142 40h60M142 52h90M142 64h76M142 76h84"/><path d="M258 34l8 8-52 52-12 4 4-12z" fill="#fff"/><path d="M254 38l8 8"/></g>
        <g><rect x="52" y="64" width="46" height="14" rx="3" transform="rotate(-28 75 71)" fill="#2563eb" stroke="none" opacity=".9"/><path d="M46 86l14-7" /></g>
        <g><path d="M282 92c10-10 20-8 28 0" /><circle cx="318" cy="86" r="2.5" fill="#111110"/></g></svg>`;
    function studyTiles() {
        const grid = $('#study-material-grid'); if (!grid || grid.dataset.nb) return; grid.dataset.nb = '1';
        const glyphs = { syllabus: 'PDF', pyq: 'PDF', practicals: 'DOC', notes: 'PDF', assignments: 'DOC', projects: 'ZIP' };
        $$(':scope > button', grid).forEach((b) => { const k = Object.keys(glyphs).find((g) => b.id.toLowerCase().includes(g)) || 'notes'; b.appendChild(el('span', 'nb-glyph', glyphs[k])); });
        const fig = el('div', 'nb-paperstack', paperStack); grid.parentElement.insertBefore(fig, grid);
    }

    /* ---------- 8. Subject icon set ---------- */
    const icons = {
        brain: '<path d="M9 3a3 3 0 0 0-3 3v1a3 3 0 0 0-2 5 3 3 0 0 0 2 5v1a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM15 3a3 3 0 0 1 3 3v1a3 3 0 0 1 2 5 3 3 0 0 1-2 5v1a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/>',
        atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(-60 12 12)"/>',
        code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13 4l-2 16"/>',
        chart: '<path d="M3 20h18M6 16V9M11 16V4M16 16v-6M21 16v-3"/>',
        book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h14"/><path d="M9 7h7"/>',
        flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7 15h10"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
        pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M13 7l3 3"/>',
        sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
        people: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20a5 5 0 0 1 6-5"/>',
    };
    const iconFor = (n = '') => { n = n.toLowerCase();
        if (/psych|brain|mind|neuro|cognit/.test(n)) return 'brain'; if (/physic|chem|atom|science|quantum/.test(n)) return 'atom'; if (/code|program|comput|software|python|java|web|data|ai|machine/.test(n)) return 'code';
        if (/business|market|econom|finance|account|commerce|manage/.test(n)) return 'chart'; if (/math|stat|algebra|calc/.test(n)) return 'sigma'; if (/bio|lab|medic|health/.test(n)) return 'flask';
        if (/geo|history|world|politic|law|social|environment/.test(n)) return 'globe'; if (/design|art|writ|language|english|hindi|literature|creative/.test(n)) return 'pen'; if (/human|socio|people|education|teach/.test(n)) return 'people'; return 'book'; };
    const iconSvg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`;
    function subjectIcons() {
        $$('#subjects-grid .subject-item').forEach((c) => { if (c.querySelector('.nb-subject-icon')) return; const name = c.querySelector('h2')?.textContent || ''; c.prepend(el('span', 'nb-subject-icon', iconSvg(iconFor(name)))); });
    }

    /* ---------- 9. Condition badge icons ---------- */
    const condIcon = { new: '<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4zM5 17l.8 2 2 .8-2 .8L5 22l-.8-1.4-2-.8 2-.8zM19 15l.6 1.6 1.6.6-1.6.6L19 19.5l-.6-1.6-1.6-.6 1.6-.6z"/>', good: '<path d="M20 6L9 17l-5-5"/>', okay: '<path d="M4 12h16"/>', old: '<path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6"/>' };
    function conditions() {
        const modal = $('#courseModal');
        watch(modal, () => $$('.bg-indigo-100.rounded-full', modal).forEach((b) => { if (b.classList.contains('nb-cond')) return; b.classList.add('nb-cond'); const k = (b.textContent.trim().toLowerCase().match(/new|good|okay|old/) || ['good'])[0]; b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${condIcon[k]}</svg>`); }));
    }

    /* ---------- 10. Leaderboard: geometric avatars, medals, confetti ---------- */
    const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    function geoAvatar(name) {
        const h = hash(name || 'nexbook'); const hue = h % 360; const a = `hsl(${hue} 42% 88%)`; const b = `hsl(${hue} 38% 30%)`; const cells = [];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { if ((h >> (r * 3 + c)) & 1) { cells.push(`<rect x="${c * 20}" y="${r * 20}" width="20" height="20"/>`); if (c < 2) cells.push(`<rect x="${(4 - c) * 20}" y="${r * 20}" width="20" height="20"/>`); } }
        return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${a}"/><g fill="${b}">${cells.join('')}</g></svg>`)}`;
    }
    const medal = (fill, dark) => `<svg class="nb-medal" viewBox="0 0 30 40" aria-hidden="true"><path d="M8 0h6l4 12H8z" fill="#c62828"/><path d="M16 0h6l-4 12h-6z" fill="#ef5350"/><circle cx="15" cy="26" r="12" fill="${fill}"/><circle cx="15" cy="26" r="8.5" fill="none" stroke="${dark}" stroke-width="1.4"/><path d="M10 27l3 3 7-7" fill="none" stroke="${dark}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    function leaderboard() {
        $$('[id^="leaderboard"] img[src*="placehold.co"], [id^="top-3-section"] img[src*="placehold.co"]').forEach((img) => {
            const name = img.closest('div')?.querySelector('h3, span.text-lg, .font-medium')?.textContent?.trim() || img.alt; img.src = geoAvatar(name); img.classList.add('nb-avatar');
        });
        $$('[id^="top-3-section-NEXBOOK"] .grid').forEach((g) => {
            const cards = $$(':scope > div', g); const order = [['#c0c4cc', '#6b7280'], ['#f5c542', '#8a6508'], ['#d4935a', '#7a4a1d']];
            cards.forEach((c, i) => { if (c.querySelector('.nb-medal') || !order[i]) return; const wrap = el('span', null, medal(...order[i])); const m = wrap.firstElementChild; m.style.cssText = 'right:10px;top:8px;'; c.appendChild(m); });
            const first = cards[1]; if (first && !first.dataset.nbConf) { first.dataset.nbConf = '1'; whenVisible(first, () => { if (reduceMotion) return; const box = el('span', 'nb-confetti'); const cols = ['#f5c542', '#2563eb', '#16a34a', '#ef4444', '#111110']; for (let i = 0; i < 26; i++) { const p = el('i'); p.style.background = cols[i % cols.length]; p.style.setProperty('--dx', `${(Math.random() - 0.5) * 260}px`); p.style.setProperty('--dy', `${-40 - Math.random() * 160}px`); p.style.animationDelay = `${Math.random() * 0.25}s`; box.appendChild(p); } first.appendChild(box); setTimeout(() => box.remove(), 2200); }); }
        });
    }

    /* ---------- 11. Empty-state illustrations ---------- */
    const emptyArt = `<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M18 22h34l6 6h44v46H18z"/><path d="M18 36h84"/><path d="M46 58h28M52 66h16"/><circle cx="96" cy="20" r="6"/><path d="M100 24l8 8"/></svg>`;
    function emptyStates() {
        const fix = (root) => $$('p', root).forEach((p) => { const t = p.textContent.trim(); if (!/^No (books|results) found/i.test(t) || p.closest('.nb-empty')) return; const box = p.parentElement; box.classList.add('nb-empty'); box.insertAdjacentHTML('afterbegin', emptyArt); p.textContent = t.replace(/ for the selected criteria\./, ' here yet.').replace(/\.$/, '') + ' — try another subject or condition.'; });
        watch($('#courseModal'), () => fix($('#courseModal'))); watch($('#academy-x'), () => fix($('#academy-x')));
    }

    /* ---------- 12. Mobile carousels: swipe dots ---------- */
    function carousels() {
        ['platforms', 'universities', 'subjects'].forEach((id) => {
            const grid = $(`#${id}-grid`); if (!grid || grid.dataset.nbDots) return; const n = grid.children.length; if (!n) return; grid.dataset.nbDots = '1';
            const hint = el('div', 'nb-swipe-hint', Array.from({ length: Math.min(n, 12) }, (_, i) => `<i${i ? '' : ' class="is-on"'}></i>`).join('')); grid.insertAdjacentElement('afterend', hint);
            grid.addEventListener('scroll', () => { const i = Math.round(grid.scrollLeft / (grid.scrollWidth / n)); $$('i', hint).forEach((d, k) => d.classList.toggle('is-on', k === Math.min(i, 11))); }, { passive: true });
        });
    }

    /* ---------- 14. Auth modal — logo, copy, social proof ---------- */
    function authModal() {
        const box = $('#auth-view-container'); if (!box) return;
        watch(box, () => {
            const form = $('#authForm', box); if (!form || form.dataset.nb) return; form.dataset.nb = '1';
            const h2 = box.previousElementSibling; const isLogin = !!$('#showRegister', form);
            if (h2 && h2.tagName === 'H2') { h2.textContent = isLogin ? 'Welcome back' : 'Create your account'; if (!$('.nb-auth-logo', h2.parentElement)) h2.insertAdjacentHTML('beforebegin', '<img class="nb-auth-logo" src="images/imgi_1_open%20(1).webp" alt="" width="46" height="46">'); }
            $$('.nb-auth-copy', box.parentElement).forEach((n) => n.remove());
            box.insertAdjacentHTML('beforebegin', `<p class="nb-auth-copy">${isLogin ? 'One account for books, notes and Thinkly AI.' : 'Free for every college student. Takes 20 seconds.'}</p>`);
            const names = ['Aarav', 'Ananya', 'Rohan', 'Priya']; form.insertAdjacentHTML('beforeend', `<div class="nb-auth-proof"><span class="nb-avs">${names.map((n) => `<img class="nb-avatar" src="${geoAvatar(n)}" alt="">`).join('')}</span>Trusted by students across campus</div>`);
        }, { childList: true });
    }

    /* ---------- 15. Backpack checkout — steps + trust row ---------- */
    function checkout() {
        const box = $('#backpackCheckoutModalContent'); if (!box) return;
        watch(box, () => {
            const form = $('#checkoutForm', box); if (!form || form.dataset.nb) return; form.dataset.nb = '1';
            const intro = form.previousElementSibling; const steps = el('div', 'nb-steps', ['Address', 'Review', 'Confirm'].map((s, i) => `<span class="nb-step${i ? '' : ' is-on'}"><i>${i + 1}</i>${s}</span>`).join(''));
            (intro && intro.tagName === 'P' ? intro : form).insertAdjacentElement('beforebegin', steps);
            const right = form.children[1]; if (right) right.insertAdjacentHTML('beforeend', `<div class="nb-trust"><span><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Free campus delivery</span><span><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Pay on hand</span><span><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Student-verified sellers</span></div>`);
            const upd = () => { const req = $$('input[required], select[required]', form); const done = req.length && req.every((i) => i.value.trim()); const st = $$('.nb-step', steps); st[0].classList.toggle('is-done', done); st[0].classList.toggle('is-on', !done); st[1].classList.toggle('is-on', done); };
            form.addEventListener('input', upd); form.addEventListener('change', upd);
            form.addEventListener('submit', () => { const st = $$('.nb-step', steps); st.forEach((s) => s.classList.add('is-done')); st[2].classList.add('is-on'); });
        }, { childList: true });
    }

    /* ---------- 16. Thinkly AI — suggestion cards ---------- */
    function thinklyCards() {
        const pills = $('#expandedQuickPills'); const view = $('#expandedView'); if (!pills || !view || $('.nb-suggest')) return;
        const cards = [
            ['Summarise my notes', 'Paste a chapter, get the gist', '<path d="M6 4h9l5 5v11H6z"/><path d="M15 4v5h5M9 13h8M9 17h5"/>'],
            ['Make a quiz', '10 MCQs from any topic', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><circle cx="11.5" cy="17" r=".6"/>'],
            ['Explain a topic', 'Like I\'m in first year', '<path d="M12 3l9 5-9 5-9-5z"/><path d="M7 11v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/>'],
            ['Plan my revision', '7-day schedule before exams', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2 2 4-4"/>'],
        ];
        const box = el('div', 'nb-suggest', cards.map(([t, s, p]) => `<button type="button" data-q="${t}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg><span><b>${t}</b><small>${s}</small></span></button>`).join(''));
        pills.insertAdjacentElement('beforebegin', box);
        box.addEventListener('click', (e) => { const b = e.target.closest('button[data-q]'); if (!b) return; const input = $('#expandedSearchInput'); if (!input) return; input.value = b.dataset.q + ': '; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); view.classList.add('nb-has-messages'); });
        const out = $('#expandedChatOutput'); if (out) new MutationObserver(() => view.classList.toggle('nb-has-messages', out.children.length > 0)).observe(out, { childList: true });
    }

    /* ---------- 17. Free Books — hands illustration + campus map ---------- */
    const hands = {
        grab: `<svg viewBox="0 0 120 90" fill="none" stroke="#111110" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="44" y="22" width="34" height="44" rx="3" fill="#fff"/><path d="M50 30h22M50 38h22M50 46h14"/><path d="M20 70c0-10 6-16 14-18l12-2v18c0 6-8 12-14 12-8 0-12-4-12-10z" fill="#f7d9c4"/><path d="M34 52l-6-10M40 50l-4-12M46 50l-2-12"/></svg>`,
        give: `<svg viewBox="0 0 120 90" fill="none" stroke="#111110" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="42" y="20" width="36" height="44" rx="3" fill="#fff"/><path d="M48 28h24M48 36h24M48 44h16"/><path d="M100 64c0-10-6-16-14-18l-12-2v18c0 6 8 12 14 12 8 0 12-4 12-10z" fill="#f7d9c4"/><path d="M86 46l6-10M80 44l4-12M74 44l2-12"/><path d="M20 40l8-4M20 52l8 0M22 64l7 3" stroke="#2563eb"/></svg>`,
        swap: `<svg viewBox="0 0 120 90" fill="none" stroke="#111110" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="30" width="28" height="36" rx="3" fill="#fff"/><rect x="78" y="24" width="28" height="36" rx="3" fill="#2563eb" fill-opacity=".12"/><path d="M20 38h16M20 46h16M84 32h16M84 40h16"/><path d="M48 36h22l-5-5M72 54H50l5 5"/></svg>`,
    };
    const campusMap = `<svg viewBox="0 0 600 220" aria-hidden="true">
        <rect width="600" height="220" fill="#f7f6f2"/>
        <g stroke="#e6e3da" stroke-width="10" stroke-linecap="round"><path d="M40 160h520"/><path d="M140 20v180M420 30v170"/><path d="M140 90h280"/></g>
        <g fill="#fff" stroke="#111110" stroke-width="1.3"><rect x="60" y="40" width="60" height="36" rx="3"/><rect x="160" y="110" width="90" height="36" rx="3"/><rect x="300" y="40" width="100" height="36" rx="3"/><rect x="440" y="110" width="70" height="36" rx="3"/><rect x="460" y="40" width="90" height="30" rx="3"/></g>
        <g fill="none" stroke="#111110" stroke-width="1.3"><path d="M70 50h8M70 60h8M90 50h8M90 60h8M170 120h10M190 120h10M210 120h10M310 50h10M330 50h10M350 50h10M370 50h10M450 120h10M470 120h10M490 120h10"/></g>
        <g font-family="Inter, system-ui" font-size="10" fill="#111110" opacity=".75"><text x="62" y="92">Library</text><text x="162" y="162">Science Block</text><text x="302" y="92">Main Building</text><text x="442" y="162">Hostel</text><text x="462" y="86">Canteen</text></g>
        <g stroke="#c8c4b8" stroke-width="1"><circle cx="250" cy="190" r="9" fill="#dfe8d6"/><circle cx="330" cy="195" r="7" fill="#dfe8d6"/><circle cx="560" cy="180" r="8" fill="#dfe8d6"/></g>
        <path class="route" d="M90 80 C120 100, 130 110, 140 160 S300 170, 300 90" fill="none" stroke="#2563eb" stroke-width="2"/>
        <g class="pin"><path d="M300 62c-8 0-14 6-14 14 0 10 14 22 14 22s14-12 14-22c0-8-6-14-14-14z" fill="#111110"/><circle cx="300" cy="76" r="5" fill="#fff"/></g>
        <g><circle cx="90" cy="80" r="7" fill="#2563eb"/><circle cx="90" cy="80" r="3" fill="#fff"/><text x="104" y="84" font-family="Inter, system-ui" font-size="10" font-weight="600" fill="#2563eb">You</text></g></svg>`;
    function freeBooks() {
        const link = $('#claim-now-img-link'); const col = link?.parentElement?.children[1]; if (!col || $('.nb-hands')) return;
        col.prepend(el('div', 'nb-hands', ['grab', 'give', 'swap'].map((k) => `<figure>${hands[k]}<figcaption>${k} it</figcaption></figure>`).join('')));
        col.appendChild(el('figure', 'nb-map', `${campusMap}<figcaption><i></i>Free hand-on delivery within campus · meet at a spot you choose</figcaption>`));
    }

    /* ---------- 18. Footer skyline ---------- */
    function skyline() {
        const f = $('footer.footer-premium'); if (!f || $('.nb-skyline')) return;
        const W = 1440, b = []; let x = 0; let seed = 7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
        while (x < W) { const w = 40 + rnd() * 90, h = 30 + rnd() * 90; b.push({ x, w, h }); x += w + 6 + rnd() * 14; }
        const bl = b.map(({ x, w, h }) => { const wins = []; for (let r = 0; r < Math.floor(h / 16); r++) for (let c = 0; c < Math.floor(w / 16); c++) if (rnd() > 0.45) wins.push(`<rect class="win" x="${(x + 6 + c * 16).toFixed(0)}" y="${(140 - h + 8 + r * 16).toFixed(0)}" width="6" height="7" fill="#f5c542"/>`); return `<rect x="${x.toFixed(0)}" y="${(140 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#1b1b1a"/>${wins.join('')}`; }).join('');
        const svg = `<svg class="nb-skyline" viewBox="0 0 ${W} 140" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="nbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfbfa"/><stop offset="1" stop-color="#e9e7e1"/></linearGradient></defs><rect width="${W}" height="140" fill="url(#nbSky)"/><circle cx="1240" cy="38" r="16" fill="#fff" stroke="#111110" stroke-opacity=".15"/>${bl}<rect y="138" width="${W}" height="2" fill="#111110"/></svg>`;
        f.insertAdjacentHTML('beforebegin', svg);
    }

    /* ---------- 19. Micro-copy + skeletons ---------- */
    function microCopy() {
        const n = Object.keys((typeof courseData !== 'undefined') ? courseData : (window.courseData || {})).length; const btn = $('#view-more-container-courses .view-toggle-btn');
        if (btn && n) { btn.dataset.viewMoreText = `Show all ${n} courses`; btn.dataset.viewLessText = 'Show fewer'; if (/view all/i.test(btn.textContent)) btn.textContent = `Show all ${n} courses`; }
        $$('#study-material-grid p.font-semibold').forEach((p) => { p.textContent = 'Open'; });
        watch($('#academy-x-content'), () => { $$('.course-card .plus-icon + span', $('#academy-x-content')).forEach((s) => { if (s.textContent.trim() === 'View Details') s.textContent = 'Explore'; }); $$('#view-more-ai-courses .view-toggle-btn, #view-more-platforms .view-toggle-btn, #view-more-universities .view-toggle-btn, #view-more-subjects .view-toggle-btn').forEach((b) => { if (/^view more$/i.test(b.textContent.trim())) { b.textContent = 'Show all'; b.dataset.viewMoreText = 'Show all'; } }); });
    }
    function skeletons() {
        const host = $('#academy-x-content'); if (!host || host.children.length) return;
        host.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">${'<div class="skeleton-card"><div class="skeleton-img"></div><div class="skeleton-text"></div><div class="skeleton-text" style="width:60%"></div></div>'.repeat(3)}</div>`;
    }

    /* ---------- boot ---------- */
    onReady(() => {
        skeletons(); sectionMarks(); ticker(); magnetic(); haptic(); overscroll(); counters(); studyTiles(); conditions(); leaderboard(); emptyStates(); authModal(); checkout(); thinklyCards(); freeBooks(); skyline(); microCopy();
        watch($('#course-selection-container'), decorateMajors, { childList: true });
        watch($('#academy-x-content'), () => { subjectIcons(); carousels(); });
        window.NB_PREMIUM = { geoAvatar, countUp };
    });
})();
