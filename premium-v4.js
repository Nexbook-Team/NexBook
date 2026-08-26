/* ==========================================================================
   NEXBOOK — premium-v4.js  (illustrated Free Resources, cobe globe, flips, notebook details)
   Presentation only. Never touches Firebase or existing handlers.
   ========================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const geoAvatar = (n) => (window.NB_PREMIUM && window.NB_PREMIUM.geoAvatar) ? window.NB_PREMIUM.geoAvatar(n) : '';
    const onReady = (fn) => (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
    const whenIn = (node, fn, threshold = 0.25) => { if (!('IntersectionObserver' in window) || document.hidden) { fn(); return; } const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold }); io.observe(node); };
    const watch = (t, fn) => { if (!t) return; let h; const run = () => { clearTimeout(h); h = setTimeout(fn, 60); }; new MutationObserver(run).observe(t, { childList: true, subtree: true }); run(); };
    const L = 'stroke="#111110" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"';

    /* ---------- 1. Free Resources illustrations ---------- */
    const FR = {
        notes: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="40" cy="48" rx="28" ry="8"/><path d="M14 12h30a4 4 0 0 1 4 4v32H18a4 4 0 0 1-4-4z" fill="#fff"/><path d="M14 12v32a4 4 0 0 0 4 4"/><path d="M20 22h20M20 30h20M20 38h12"/><g class="mv"><path d="M52 10l9 9-20 20-11 2 2-11z" fill="#fff"/><path d="M50 12l9 9" /></g></svg>`,
        pyq: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><path d="M20 6h26l10 10v36H20z" fill="#fff"/><path d="M46 6v10h10"/><path d="M26 24h22M26 32h22M26 40h14"/><g class="mv"><circle cx="54" cy="44" r="9" fill="#fff"/><path d="M50 44l3 3 5-6"/></g></svg>`,
        assignment: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><path d="M18 10h34v40H18z" fill="#fff"/><path d="M24 20h8M24 28h22M24 36h22M24 44h14"/><path d="M26 20l2 2 4-4"/><g class="mv"><path d="M56 22l7 7-14 14-9 2 2-9z" fill="#fff"/></g></svg>`,
        practicals: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><path d="M30 6h14M33 6v14L18 46a4 4 0 0 0 3.5 6h31a4 4 0 0 0 3.5-6L41 20V6" fill="#fff"/><path d="M24 38h26"/><g class="mv"><circle cx="32" cy="44" r="2" class="ink"/><circle cx="40" cy="47" r="1.5" class="ink"/><circle cx="36" cy="30" r="2"/><circle cx="30" cy="24" r="1.3"/></g></svg>`,
        quiz: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><rect x="16" y="10" width="42" height="40" rx="6" fill="#fff"/><path d="M30 24a7 7 0 1 1 9.5 6.5c-1.8.8-2.5 2-2.5 4"/><circle cx="37" cy="40" r="1.4" class="ink"/><g class="mv"><rect x="50" y="4" width="16" height="16" rx="4" fill="#fff"/><path d="M54 12l3 3 5-6"/></g></svg>`,
        flashcard: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><rect x="22" y="22" width="36" height="24" rx="4" fill="#fff" transform="rotate(6 40 34)"/><rect x="18" y="16" width="36" height="24" rx="4" fill="#fff" transform="rotate(-4 36 28)"/><g class="mv"><rect x="16" y="10" width="36" height="24" rx="4" fill="#fff"/><path d="M24 19h14M24 26h20"/></g></svg>`,
        mindmap: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><path d="M37 28L18 14M37 28l19-14M37 28L16 42M37 28l22 14"/><circle cx="18" cy="14" r="5" fill="#fff"/><circle cx="56" cy="14" r="5" fill="#fff"/><circle cx="16" cy="42" r="5" fill="#fff"/><circle cx="59" cy="42" r="5" fill="#fff"/><g class="mv"><circle cx="37" cy="28" r="8" class="ink"/><circle cx="37" cy="28" r="3" fill="#fff" stroke="none"/></g></svg>`,
        pg: `<svg viewBox="0 0 74 60"><ellipse class="tint" cx="37" cy="50" rx="28" ry="7"/><path d="M14 28L37 10l23 18" /><path d="M20 24v26h34V24" fill="#fff"/><path d="M20 24L37 10l17 14"/><rect x="26" y="36" width="10" height="14" fill="#fff"/><rect x="40" y="32" width="8" height="7" fill="#fff"/><g class="mv"><path d="M44 20v-8h4v11" fill="#fff"/></g></svg>`,
    };
    function freeResources() {
        const host = $('[id^="freeResource"]')?.closest('.grid'); if (!host) return;
        $$(':scope > button, :scope > a', host).forEach((b) => {
            if ($('.nb-fr', b)) return; const k = (b.id.replace(/freeResource|Btn/g, '').toLowerCase());
            const key = /pyq/.test(k) ? 'pyq' : /assign/.test(k) ? 'assignment' : /pract/.test(k) ? 'practicals' : /quiz/.test(k) ? 'quiz' : /flash/.test(k) ? 'flashcard' : /mind/.test(k) ? 'mindmap' : /pg|room|coming/.test(k) ? 'pg' : 'notes';
            b.insertAdjacentElement('afterbegin', el('span', 'nb-fr', FR[key]));
        });
    }

    /* ---------- 2. Cobe globe (3–4 university pins) ---------- */
    async function cobeGlobe() {
        const wrap = $('.nb-globe'); if (!wrap || wrap.dataset.cobe) return; wrap.dataset.cobe = '1';
        const markers = [
            { id: 'harvard', location: [42.3770, -71.1167], label: 'Harvard' }, { id: 'stanford', location: [37.4275, -122.1697], label: 'Stanford' },
            { id: 'oxford', location: [51.7548, -1.2544], label: 'Oxford' }, { id: 'jaipur', location: [26.9124, 75.7873], label: 'You · Jaipur', you: true },
        ];
        const legend = el('div', 'nb-globe-legend', markers.map((m) => `<span class="${m.you ? 'you' : ''}"><i></i>${m.label}</span>`).join(''));
        wrap.insertAdjacentElement('afterend', legend);
        if (reduceMotion) return; const test = document.createElement('canvas'); if (!(test.getContext('webgl') || test.getContext('experimental-webgl'))) return;
        let createGlobe; try { createGlobe = (await import('https://esm.sh/cobe@0.6.3')).default; } catch { return; } // fallback: SVG globe stays
        const canvas = el('canvas'); canvas.width = 480; canvas.height = 480; wrap.classList.add('is-cobe'); wrap.appendChild(canvas);
        let phi = 0, drag = null, off = 0, vel = 0, lastX = 0;
        let globe; try { globe = createGlobe(canvas, {
            devicePixelRatio: 2, width: 480, height: 480, phi: 0, theta: 0.22, dark: 0, diffuse: 1.5, mapSamples: 16000, mapBrightness: 10,
            baseColor: [1, 1, 1], markerColor: [0.15, 0.39, 0.92], glowColor: [0.94, 0.93, 0.91], opacity: 0.7, markerElevation: 0.01,
            markers: markers.map((m) => ({ location: m.location, size: m.you ? 0.05 : 0.035 })),
            arcs: [{ from: markers[3].location, to: markers[0].location }, { from: markers[3].location, to: markers[2].location }], arcColor: [0.15, 0.39, 0.92], arcWidth: 0.5, arcHeight: 0.25,
            onRender: (s) => { if (!drag) { phi += 0.004; off += vel; vel *= 0.95; } s.phi = phi + off; },
        }); } catch { canvas.remove(); wrap.classList.remove('is-cobe'); return; }
        canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; lastX = e.clientX; canvas.style.cursor = 'grabbing'; });
        addEventListener('pointermove', (e) => { if (drag === null) return; off += (e.clientX - lastX) / 200; vel = (e.clientX - lastX) / 400; lastX = e.clientX; }, { passive: true });
        addEventListener('pointerup', () => { drag = null; canvas.style.cursor = 'grab'; }, { passive: true });
        requestAnimationFrame(() => canvas.classList.add('is-ready'));
        whenIn(wrap, () => {}, 0);
        window.NB_GLOBE = globe;
    }

    /* ---------- 3. Parallax paper layers ---------- */
    function paper() {
        const hero = $('#top'); if (!hero || $('.nb-paper')) return;
        const shapes = {
            cloud: `<svg viewBox="0 0 150 70"><path d="M30 60a20 20 0 0 1 4-39 26 26 0 0 1 50-6 18 18 0 0 1 34 10 16 16 0 0 1 8 35z" fill="#fff" stroke="rgba(17,17,16,0.12)"/></svg>`,
        };
        const layers = Object.entries(shapes).map(([k, svg], i) => { const n = el('div', `nb-paper nb-paper--${k}`, svg); n.dataset.speed = [0.18][i]; hero.insertBefore(n, hero.querySelector(':scope > .max-w-5xl')); return n; });
        if (reduceMotion) return; let raf;
        const tick = () => { raf = null; const y = scrollY; layers.forEach((n) => { n.style.transform = `translate3d(0, ${(-y * n.dataset.speed).toFixed(1)}px, 0) rotate(${(y / 40 * (n.dataset.speed)).toFixed(2)}deg)`; }); };
        addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true }); tick();
    }

    /* ---------- 4. Hero illustration mode ---------- */
    function heroIllustration() {
        const hero = $('#top'); if (!hero || $('.nb-campus')) return;
        const scene = `<svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <g><path d="M0 470h1200"/><path d="M120 470c40-20 80-20 120 0M700 470c60-24 120-24 180 0"/><ellipse cx="300" cy="470" rx="120" ry="6"/></g>
            <g><rect x="140" y="250" width="300" height="220" rx="4"/><path d="M140 250l150-90 150 90"/><rect x="220" y="300" width="44" height="60"/><rect x="300" y="300" width="44" height="60"/><rect x="270" y="400" width="50" height="70"/><path d="M290 160v-40h20v20"/><rect x="380" y="300" width="44" height="60"/><path d="M160 470V250M420 470V250"/></g>
            <g><rect x="760" y="300" width="260" height="170" rx="4"/><path d="M760 300h260M790 330h30v40h-30zM850 330h30v40h-30zM910 330h30v40h-30zM970 330h30v40h-30z"/><path d="M880 470v-70h40v70"/><path d="M740 300l150-60 150 60"/><circle cx="890" cy="270" r="14"/><path d="M890 262v8l5 3"/></g>
            <g><circle cx="600" cy="360" r="48"/><path d="M600 408v62M560 470h80"/><path d="M560 330c-30-30-10-70 20-60M640 330c30-30 10-70-20-60"/><path d="M575 350c10-8 40-8 50 0"/></g>
            <g><circle cx="1080" cy="430" r="32"/><circle cx="1160" cy="430" r="32"/><path d="M1080 430l30-50h40l10 50M1110 380l-10 50M1140 380l-8-20h24"/><path d="M1090 372l-20 4"/></g>
            <g><circle cx="470" cy="362" r="14"/><path d="M470 376v50l-16 44M470 426l16 44M470 390l-26 20M470 390l26 6"/><rect x="490" y="388" width="26" height="18" rx="2" transform="rotate(-15 503 397)"/><circle cx="380" cy="372" r="14"/><path d="M380 386v48l-14 36M380 434l14 36M380 400l-24 14M380 400l26 16"/><rect x="340" y="410" width="22" height="28" rx="2"/></g>
            <g class="ac"><path d="M680 120c20-10 40 10 20 25s-40-5-20-25z"/><path d="M60 140l12 6-8 10"/><path d="M1040 150l10-4 4 10M1060 130l-30 38"/><path d="M560 150q10 16 0 32 10 16 0 32"/></g></svg>`;
        hero.insertBefore(el('div', 'nb-campus', scene), hero.firstElementChild);
        const tg = el('button', 'nb-hero-toggle', '<i></i>Illustration'); tg.type = 'button'; tg.setAttribute('aria-pressed', 'false'); hero.appendChild(tg);
        const apply = (on) => { document.documentElement.classList.toggle('nb-illus', on); tg.setAttribute('aria-pressed', String(on)); localStorage.setItem('nb-hero-mode', on ? 'illus' : 'photo'); };
        tg.addEventListener('click', () => apply(!document.documentElement.classList.contains('nb-illus')));
        if (localStorage.getItem('nb-hero-mode') === 'illus') apply(true);
    }

    /* ---------- 5. Book card flip + 8. Sold sticker ---------- */
    const condArt = { new: 'M3 3h12l3 3v12H3z M15 3v3h3 M6 8h7 M6 11h7', good: 'M3 3h12l3 3v12H3z M6 8h7 M6 11h7 M18 18l-4 0 4-4z', okay: 'M3 3h12l3 3v12H3z M6 8h7 M18 18l-5 0 5-5z M11 17l-3 1 1-3', old: 'M3 3h12l3 3v12H3z M6 8h7 M2 9h4v2H2z M2 13h4v2H2z M18 18l-5 0 5-5z' };
    function bookFlip() {
        const modal = $('#courseModal'); if (!modal) return;
        watch(modal, () => $$('.rounded-2xl.shadow-lg.flex.flex-col', modal).forEach((card) => {
            if (card.dataset.nbFlip || !$('.buy-now-btn', card)) return; card.dataset.nbFlip = '1';
            const title = $('h3', card)?.textContent.trim() || 'Book'; const author = ($('p.text-sm', card)?.textContent || '').replace(/^by\s*/i, '').trim();
            const cond = ($('.nb-cond', card)?.textContent.trim().toLowerCase().match(/new|good|okay|old/) || ['good'])[0]; const price = $('.nb-price, .font-roboto.text-4xl', card)?.textContent.replace(/campus price/i, '').trim() || '';
            const verified = !!$('svg + span, .inline-flex.items-center', card) && /verified/i.test(card.textContent);
            const soldOut = /out of stock|sold/i.test(card.textContent);
            const inner = el('div', 'nb-flip-inner'); const front = el('div', 'nb-flip-front'); while (card.firstChild) front.appendChild(card.firstChild); inner.appendChild(front);
            const back = el('div', 'nb-flip-back', `<h4>${title}</h4>
                <div class="row"><svg viewBox="0 0 24 24"><path d="${condArt[cond]}"/></svg>Condition: <b style="text-transform:capitalize">${cond}</b></div>
                <div class="row"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>Hand-on delivery · meet anywhere on campus</div>
                <div class="row"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>${verified ? 'Verified seller · NEXBOOK checked' : 'Student seller · pay on hand'}</div>
                <div class="seller"><img src="${geoAvatar(author || title)}" alt=""><span><b>${author ? 'by ' + author : 'Senior on campus'}</b><small>${price ? price + ' · ' : ''}Pay when you receive</small></span></div>
                <button type="button" class="back-cta">Buy now →</button>`);
            inner.appendChild(back); card.appendChild(inner); card.classList.add('nb-flip'); card.style.position = 'relative';
            const btn = el('button', 'nb-flip-btn', 'i'); btn.type = 'button'; btn.title = 'Flip for details'; card.appendChild(btn);
            btn.addEventListener('click', (e) => { e.stopPropagation(); card.classList.toggle('is-flipped'); });
            $('.back-cta', back).addEventListener('click', (e) => { e.stopPropagation(); card.classList.remove('is-flipped'); setTimeout(() => $('.buy-now-btn', card)?.click(), 350); });
            if (finePointer) { let t; card.addEventListener('mouseenter', () => { t = setTimeout(() => card.classList.add('is-flipped'), 650); }); card.addEventListener('mouseleave', () => { clearTimeout(t); card.classList.remove('is-flipped'); }); }
            if (soldOut) front.appendChild(el('span', 'nb-sold', 'Sold'));
        }));
    }

    /* ---------- 6–7. Sell-flow mascot + price guidance ---------- */
    function sellGuide() {
        const form = $('#sellBookForm'); if (!form || $('.nb-guide', form.parentElement)) return;
        const tips = { bookTitle: ['Step 1', 'Book ka naam jaisa cover par likha hai — seniors usi se search karte hain.'], authorName: ['Step 2', 'Author add karo — R.D. Sharma wali book 2× jaldi bikti hai.'], condition: ['Step 3', 'Honest condition rakho. "Good" with notes inside bhi chalta hai!'], price: ['Step 4', 'Price rakho — most books 40–60% of MRP par jaldi bikti hain.'], default: ['Thinkly says', 'Photo kheencho, price rakho — 1 minute me list ho jaati hai.'] };
        const faces = { happy: 'M4 10c5-6 17-6 22 0', excited: 'M4 12c5-10 17-10 22 0', thinking: 'M4 8c5 3 17 3 22 0' };
        const g = el('div', 'nb-guide', `<span class="face"><svg viewBox="0 0 30 16"><path d="${faces.happy}"/></svg></span><p><b>${tips.default[0]}</b>${tips.default[1]}</p><span class="step"><i></i><i></i><i></i><i></i></span>`);
        form.insertAdjacentElement('beforebegin', g);
        const fields = ['bookTitle', 'authorName', 'condition', 'price'];
        form.addEventListener('focusin', (e) => { const n = e.target.name; const t = tips[n] || tips.default; $('p', g).innerHTML = `<b>${t[0]}</b>${t[1]}`; $('.face path', g).setAttribute('d', n === 'price' ? faces.excited : n ? faces.happy : faces.thinking); const i = fields.indexOf(n); $$('.step i', g).forEach((d, k) => d.classList.toggle('on', k <= i)); });
        const price = $('input[name="price"]', form); if (!price || $('.nb-pricebar', form)) return;
        const bar = el('div', 'nb-pricebar', '<div class="track"><span class="pin"></span></div><div class="lbl"><span>Cheap</span><span>Sweet spot</span><span>High</span></div><div class="tip">Tip: seniors ki books usually MRP ke 40–60% par sabse jaldi bikti hain.</div>');
        price.insertAdjacentElement('afterend', bar);
        const upd = () => { const v = parseFloat(price.value) || 0; const p = Math.max(0, Math.min(1, v / 1000)); $('.pin', bar).style.left = `${(p * 100).toFixed(1)}%`; $('.tip', bar).textContent = !v ? 'Tip: seniors ki books usually MRP ke 40–60% par sabse jaldi bikti hain.' : v < 150 ? `₹${v} — bahut accessible. Jaldi bikegi.` : v <= 600 ? `₹${v} — sweet spot for used textbooks.` : `₹${v} — thoda high; condition "Like new" ho to theek hai.`; };
        price.addEventListener('input', upd); upd();
    }

    /* ---------- 9. Bundle graphic (backpack) ---------- */
    function bundle() {
        const box = $('#myBackpackContent'); if (!box) return;
        watch(box, () => { const items = $$(':scope > .space-y-4 > div', box); if (items.length < 2 || $('.nb-bundle', box)) return;
            box.firstElementChild.insertAdjacentElement('beforebegin', el('div', 'nb-bundle', `<svg viewBox="0 0 64 52"><rect x="8" y="34" width="44" height="10" rx="2" fill="#fff"/><rect x="12" y="22" width="40" height="10" rx="2" fill="#fff" transform="rotate(-3 32 27)"/><rect x="10" y="10" width="38" height="10" rx="2" fill="#fff" transform="rotate(2 29 15)"/><path d="M14 39h8M18 27h8M16 15h8"/></svg><span><b>Bundle of ${items.length} books</b><small>One delivery, one meet-up — sab saath milega.</small></span><span class="ribbon">Bundle</span>`)); });
    }

    /* ---------- 10. Skill tree ---------- */
    function skillTree() {
        const grid = $('#subjects-grid'); if (!grid || $('.nb-tree')) return; const host = grid.closest('[id$="-wrapper"]') || grid;
        const N = (x, y, t, cls = '') => `<g class="nd ${cls}"><rect x="${x - 52}" y="${y - 15}" width="104" height="30" rx="15"/><text x="${x}" y="${y + 1}">${t}</text></g>`;
        const P = (a, b) => `<path class="ln" d="M${a[0]} ${a[1] + 15} C ${a[0]} ${a[1] + 50}, ${b[0]} ${b[1] - 50}, ${b[0]} ${b[1] - 15}"/>`;
        const r = [[150, 30], [410, 30], [670, 30]], m = [[150, 120], [410, 120], [670, 120]], l = [[80, 210], [220, 210], [340, 210], [480, 210], [600, 210], [740, 210]];
        const svg = `<svg viewBox="0 0 820 240" aria-hidden="true"><text class="cap" x="410" y="-4" text-anchor="middle">WHERE EACH SUBJECT LEADS</text>
            ${P(r[0], m[0])}${P(r[1], m[1])}${P(r[2], m[2])}${P(m[0], l[0])}${P(m[0], l[1])}${P(m[1], l[2])}${P(m[1], l[3])}${P(m[2], l[4])}${P(m[2], l[5])}
            ${N(...r[0], 'Mathematics', 'root')}${N(...r[1], 'Physics', 'root')}${N(...r[2], 'Commerce', 'root')}
            ${N(...m[0], 'Statistics')}${N(...m[1], 'Electronics')}${N(...m[2], 'Finance')}
            ${N(...l[0], 'Data Science', 'leaf')}${N(...l[1], 'Machine Learning', 'leaf')}${N(...l[2], 'Robotics', 'leaf')}${N(...l[3], 'AI Research', 'leaf')}${N(...l[4], 'Fintech', 'leaf')}${N(...l[5], 'Business', 'leaf')}</svg>`;
        const t = el('div', 'nb-tree', svg); host.insertAdjacentElement('beforebegin', t); whenIn(t, () => t.classList.add('is-in'));
    }

    /* ---------- 11. Holographic sticker ---------- */
    function holo() {
        const apply = () => $$('#ai-courses-grid .course-card, #platforms-grid .card-apple-platform').forEach((c) => { if (c.dataset.nbHolo) return; if (!/certificate|free/i.test(c.textContent)) return; c.dataset.nbHolo = '1'; c.style.position = 'relative'; c.appendChild(el('span', 'nb-holo', 'Free cert')); });
        watch($('#academy-x-content'), apply);
        if (finePointer) document.addEventListener('mousemove', (e) => { const c = e.target.closest('[data-nb-holo]'); if (!c) return; const s = $('.nb-holo', c); const r = c.getBoundingClientRect(); s.style.setProperty('--a', `${((e.clientX - r.left) / r.width) * 360}deg`); s.style.setProperty('--sx', `${((e.clientX - r.left) / r.width) * 100}%`); }, { passive: true });
    }

    /* ---------- 12. Universities comparison bars (real counts from cards) ---------- */
    function uniBars() {
        const grid = $('#universities-grid'); if (!grid || $('.nb-bars') || $('.nbu')) return; // nbu handles universities UI
        const rows = $$(':scope > a', grid).map((a) => ({ n: $('h3', a)?.textContent.trim() || '', c: parseInt(($('p', a)?.textContent || '').replace(/[^\d]/g, ''), 10) || 0 })).filter((r) => r.c).sort((a, b) => b.c - a.c).slice(0, 5);
        if (rows.length < 3) return; const max = rows[0].c;
        const box = el('div', 'nb-bars', `<h5>Free courses per university</h5>${rows.map((r) => `<div class="r"><span>${r.n.replace(/University of |University/g, '').trim()}</span><span class="bar"><i data-w="${((r.c / max) * 100).toFixed(1)}"></i></span><span>${r.c.toLocaleString('en-IN')}</span></div>`).join('')}`);
        (grid.closest('[id$="-wrapper"]') || grid).insertAdjacentElement('beforebegin', box);
        whenIn(box, () => $$('i[data-w]', box).forEach((i) => { i.style.width = i.dataset.w + '%'; }));
    }

    /* ---------- 13. Spiral binding + 17. PDF frames ---------- */
    function spiral() { $$('#study-material-grid > button').forEach((b) => { if ($('.nb-spiral', b)) return; b.appendChild(el('span', 'nb-spiral', '<i></i>'.repeat(7))); }); }
    function pdfFrames() { watch(document.body, () => $$('a[data-nb-cover]:not([data-nb-pdf])').forEach((a) => { a.dataset.nbPdf = '1'; if (/\.pdf|drive\.google|docs\.google|download/i.test(a.href)) a.appendChild(el('span', 'nb-pdf', '<i></i><i></i><i></i>')); })); }

    /* ---------- 14. Highlighter ---------- */
    function highlighter() {
        const targets = [['#top p.hero-subtitle-shadow', /By Students, For Students\./], ['#browse-courses p', /a fraction of the price/], ['#academy-x p', /Free Certified Courses/], ['#study-material p', /in one place/], ['#free-books p', /share knowledge freely/]];
        targets.forEach(([sel, re]) => { const p = $$(sel).find((n) => re.test(n.textContent) && !$('.nb-hl', n)); if (!p) return; p.innerHTML = p.innerHTML.replace(re, (m) => `<span class="nb-hl">${m}</span>`); const s = $('.nb-hl', p); if (s) whenIn(s, () => s.classList.add('is-in'), 0.6); });
    }

    /* ---------- 15. Exam countdown poster (PYQ modal) ---------- */
    function examPoster() {
        const KEY = 'nb-exam-date'; const render = () => {
            const c = $('#pyqContent'); if (!c || $('.nb-exam', c)) return;
            const d = localStorage.getItem(KEY); const days = d ? Math.ceil((new Date(d) - new Date()) / 864e5) : null;
            const box = el('div', 'nb-exam', `<span class="n">${days == null ? '—' : Math.max(0, days)}</span><span><b>Exam countdown</b><p>${days == null ? 'Set your exam date' : days <= 0 ? 'Exam day — all the best!' : `${days} day${days > 1 ? 's' : ''} to semester exams`}</p><small>${days == null ? 'PYQs are the fastest way to prep. Set a date, stay on track.' : 'Solve one PYQ set a day — you\'ll cover the syllabus twice.'}</small></span><input type="date" value="${d || ''}" aria-label="Exam date">`);
            c.insertAdjacentElement('afterbegin', box); $('input', box).addEventListener('change', (e) => { localStorage.setItem(KEY, e.target.value); box.remove(); render(); });
        };
        watch(document.body, render);
    }

    /* ---------- 16. Subject mascots in empty states ---------- */
    function mascots() {
        const art = [`<svg class="nb-mascot" viewBox="0 0 120 110" ${L}><circle cx="60" cy="55" r="26" fill="#fff"/><ellipse cx="60" cy="55" rx="48" ry="16"/><ellipse cx="60" cy="55" rx="48" ry="16" transform="rotate(60 60 55)"/><ellipse cx="60" cy="55" rx="48" ry="16" transform="rotate(-60 60 55)"/><g class="blink"><circle cx="52" cy="52" r="2.5" fill="#111110"/><circle cx="68" cy="52" r="2.5" fill="#111110"/></g><path d="M53 62c4 4 10 4 14 0"/></svg>`,
            `<svg class="nb-mascot" viewBox="0 0 120 110" ${L}><path d="M20 20h36v70H26a6 6 0 0 1-6-6zM56 20h38v64a6 6 0 0 1-6 6H56z" fill="#fff"/><path d="M56 20v70"/><circle cx="42" cy="50" r="9" fill="#fff"/><circle cx="70" cy="50" r="9" fill="#fff"/><path d="M51 50h10M33 48l-8-3M79 48l8-3"/><g class="blink"><circle cx="42" cy="51" r="2.5" fill="#111110"/><circle cx="70" cy="51" r="2.5" fill="#111110"/></g><path d="M50 70c4 4 10 4 16 0"/></svg>`];
        let i = 0; watch(document.body, () => $$('.nb-empty').forEach((e) => { if (e.dataset.nbMascot) return; e.dataset.nbMascot = '1'; const old = $('svg', e); if (old) old.outerHTML = art[i++ % art.length]; }));
    }

    /* ---------- 18–19. Trophy cabinet + level-up, 20. Jar, 21. Wall ---------- */
    const TIERS = [['New Donor', 'ink'], ['Active', 'ink'], ['Royal Supporter', 'bronze'], ['King', 'silver'], ['Emperor', 'gold']];
    const crown = '<svg viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-1h14v1z"/></svg>';
    function cabinetAndLevel() {
        const orig = window.showProfileModalNEXBOOK; if (typeof orig !== 'function') return;
        window.showProfileModalNEXBOOK = async function (name, books, badgeName, rank) {
            const r = await orig.apply(this, arguments); const badge = $('#modal-badge-NEXBOOK'); const modal = $('#profile-modal-NEXBOOK'); if (!badge || !modal) return r;
            $$('.nb-cabinet, .nb-levelup', modal).forEach((n) => n.remove());
            const have = Math.max(0, TIERS.findIndex(([t]) => new RegExp(t, 'i').test(badgeName || '')));
            badge.insertAdjacentElement('afterend', el('div', 'nb-cabinet', `<h5>Trophy cabinet</h5><div class="shelf">${TIERS.map(([t, c], i) => `<span class="tr ${i <= have ? '' : 'lock'}"><span class="nb-pin nb-pin--${c}">${crown}</span>${t}</span>`).join('')}</div>`));
            const key = 'nb-rank-' + name; const prev = parseInt(localStorage.getItem(key) || '0', 10);
            if (prev && rank < prev && !reduceMotion) { const rb = el('div', 'nb-levelup', `Level up! #${prev} → #${rank}`); (modal.querySelector('.modal-content') || modal).appendChild(rb); setTimeout(() => rb.remove(), 3200); }
            localStorage.setItem(key, String(rank)); return r;
        };
    }
    function jar() {
        const host = $('#leaderboard-books-donors'); if (!host || $('.nb-jar')) return;
        const seen = new Map();
        $$('.counter-val-NEXBOOK[data-target]', host).forEach((n) => { const row = n.closest('[onclick*="showProfileModalNEXBOOK"]') || n.closest('div'); const name = (row?.getAttribute('onclick')?.match(/'([^']+)'/) || [, n.closest('div')?.textContent.trim().slice(0, 24)])[1]; if (!seen.has(name)) seen.set(name, parseInt(n.dataset.target, 10) || 0); });
        const total = Array.from(seen.values()).reduce((a, b) => a + b, 0); if (!total) return;
        const goal = Math.ceil(total / 50) * 50 + 50;
        const j = el('div', 'nb-jar', `<svg viewBox="0 0 64 80" ${L}><path d="M18 8h28M16 12h32v4l-4 6v44a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8V22l-4-6z" fill="#fff"/><clipPath id="nbJarClip"><path d="M21 22h22v44a7 7 0 0 1-7 7H28a7 7 0 0 1-7-7z"/></clipPath><g clip-path="url(#nbJarClip)"><rect class="fill" x="20" y="20" width="24" height="54" fill="#f5c542" stroke="none"/></g><path d="M26 40h6M30 50h8M26 60h8" stroke="#111110" opacity=".5"/></svg><span><b>${total} books</b><small>donated by our top ${seen.size} donors · next goal ${goal}</small></span>`);
        j.style.setProperty('--f', Math.min(1, total / goal)); host.insertAdjacentElement('afterbegin', j); whenIn(j, () => j.classList.add('is-in'));
    }
    function wall() {
        const host = $('#leaderboard-books-donors'); if (!host || $('.nb-wall')) return;
        const names = Array.from(new Set($$('h3, span.text-lg.font-medium, span.font-medium.text-lg', host).map((n) => n.textContent.trim()).filter((t) => t && t.length < 30 && !/books|donor/i.test(t))));
        if (names.length < 3) return;
        host.appendChild(el('div', 'nb-wall', `<h5>Campus donor wall</h5><div class="m">${names.map((n, i) => `<img src="${geoAvatar(n)}" alt="${n}" title="${n}" style="--r:${((i * 37) % 11) - 5}deg">`).join('')}</div>`));
    }

    /* ---------- 23. Animated favicon ---------- */
    function favicon() {
        const link = $('link[rel="icon"]'); if (!link) return; const orig = link.href; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); let t, f = 0;
        const frame = (k) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#111110'; x.beginPath(); x.roundRect(0, 0, 64, 64, 14); x.fill(); x.fillStyle = '#fff'; const w = [26, 16, 4, 16][k]; x.fillRect(32 - w, 16, w, 30); x.fillRect(33, 16, 26, 30); x.fillStyle = '#f5c542'; x.fillRect(14, 50, 36, 3); const n = (window.backpack || []).length || parseInt($('#backpackCount, .backpack-count')?.textContent || '0', 10); if (n) { x.fillStyle = '#dc2626'; x.beginPath(); x.arc(50, 14, 11, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 14px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(String(Math.min(9, n)), 50, 19); } link.href = c.toDataURL('image/png'); };
        document.addEventListener('visibilitychange', () => { if (document.hidden) { t = setInterval(() => frame(f++ % 4), 700); } else { clearInterval(t); link.href = orig; } });
    }

    /* ---------- 24. Footer "last page" ---------- */
    function theEnd() { const f = $('footer.footer-premium .f-bottom'); if (!f || $('.nb-theend')) return; f.insertAdjacentElement('beforebegin', el('div', 'nb-theend', '<b>— THE END —</b><i></i><small>Made by students, in Jaipur. Set in Playfair Display &amp; Inter.<br>Printed on recycled pixels.</small>')); }

    /* ---------- 25–26. Section tabs + scroll bookmark ---------- */
    function tabsAndBookmark() {
        // side tabs removed by design
        // bookmark: fixed in navbar area, no scroll
        const bm = el('div', 'nb-bookmark'); bm.setAttribute('aria-hidden', 'true'); document.body.appendChild(bm);
        bm.style.setProperty('--p', 0);
    }

    onReady(() => {
        freeResources(); paper(); heroIllustration(); bookFlip(); sellGuide(); bundle(); holo(); spiral(); pdfFrames(); highlighter(); examPoster(); mascots(); cabinetAndLevel(); jar(); wall(); favicon(); theEnd(); tabsAndBookmark();
        watch($('#sellBookModal'), sellGuide);
        const ax = $('#academy-x-content'); if (ax) watch(ax, () => { skillTree(); uniBars(); const g = $('.nb-globe'); if (g) whenIn(g, cobeGlobe, 0.1); });
    });
})();
