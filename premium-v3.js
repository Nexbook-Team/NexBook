/* ==========================================================================
   NEXBOOK — premium-v3.js  (illustration & graphics layer). Presentation only.
   ========================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const USERS = '44,000+';
    const data = () => (typeof courseData !== 'undefined' ? courseData : (window.courseData || {}));
    const geoAvatar = (n) => (window.NB_PREMIUM && window.NB_PREMIUM.geoAvatar) ? window.NB_PREMIUM.geoAvatar(n) : '';
    const onReady = (fn) => (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
    const whenIn = (node, fn, threshold = 0.25) => { if (!('IntersectionObserver' in window) || document.hidden) { fn(); return; } const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold }); io.observe(node); };
    const watch = (t, fn) => { if (!t) return; let h; const run = () => { clearTimeout(h); h = setTimeout(fn, 60); }; new MutationObserver(run).observe(t, { childList: true, subtree: true }); run(); };

    /* ---------- 1. Splash ---------- */
    function splash() {
        const s = $('#nb-splash'); if (!s) return;
        const done = () => s.classList.add('is-done');
        if (sessionStorage.getItem('nb-splash') || reduceMotion) { document.documentElement.classList.add('nb-no-splash'); return; }
        sessionStorage.setItem('nb-splash', '1');
        const t0 = performance.now(); const finish = () => setTimeout(done, Math.max(0, 850 - (performance.now() - t0)));
        if (document.readyState === 'complete') finish(); else addEventListener('load', finish, { once: true });
        setTimeout(done, 1900); requestAnimationFrame(() => requestAnimationFrame(() => { if (document.readyState === 'complete') finish(); }));
    }

    /* ---------- 2. 35K+ social proof (hero, auth, footer, ticker) ---------- */
    const avs = (names) => `<span class="nb-avs">${names.map((n) => `<img src="${geoAvatar(n)}" alt="" width="24" height="24">`).join('')}</span>`;
    function proof() {
        const names = ['Aarav', 'Ananya', 'Rohit', 'Priya', 'Kabir'];
        const cta = $('#top .flex.flex-col'); if (cta && !$('.nb-proof', cta.parentElement)) cta.insertAdjacentHTML('afterend', `<div class="nb-proof">${avs(names)}<span><b>${USERS}</b> active students</span><i></i></div>`);
        const fb = $('footer.footer-premium .f-brand'); if (fb && !$('.nb-proof', fb)) fb.insertAdjacentHTML('beforeend', `<div class="nb-proof">${avs(names.slice(0, 3))}<span><b>${USERS}</b> active students</span></div>`);
        const track = $('.nb-ticker__track'); if (track) $$('.nb-ticker__item', track).slice(0, 2).forEach((it, i) => { if (i === 0) it.innerHTML = `<i class="nb-ticker__dot"></i><b>${USERS}</b> active students on NEXBOOK`; });
        watch($('#auth-view-container'), () => { const p = $('#authModal .nb-auth-proof'); if (p && !p.dataset.nb) { p.dataset.nb = '1'; p.lastChild.textContent = `Trusted by ${USERS} students`; } });
    }

    /* ---------- 3. Hand-drawn note + arrow ---------- */
    function note() {
        const cta = $('#top .flex.flex-col'); if (!cta || $('.nb-note', cta)) return;
        cta.appendChild(el('span', 'nb-note', `Seniors' books, half the price<svg viewBox="0 0 54 40" aria-hidden="true"><path d="M4 4c10 4 22 14 30 30M34 34l-9-2M34 34l2-9"/></svg>`));
    }

    /* ---------- 4. Torn-paper dividers ---------- */
    function tears() {
        const secs = $$('main > section, body > section').filter((s) => s.id !== 'top' && getComputedStyle(s).position !== 'static');
        secs.forEach((s, i) => {
            if ($(':scope > .nb-tear', s)) return; const bg = getComputedStyle(s).backgroundColor; const prev = s.previousElementSibling; if (!prev) return;
            const prevBg = getComputedStyle(prev).backgroundColor; if (prevBg === bg || prevBg === 'rgba(0, 0, 0, 0)') return;
            let d = 'M0 14', x = 0, seed = i * 7 + 3; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
            while (x < 1440) { const nx = x + 18 + rnd() * 40; d += ` L${nx.toFixed(0)} ${(4 + rnd() * 18).toFixed(1)}`; x = nx; }
            d += ' L1440 0 L0 0 Z';
            s.prepend(el('div', 'nb-tear', `<svg viewBox="0 0 1440 26" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${prevBg}"/><path d="${d}" fill="none" stroke="rgba(17,17,16,0.08)" stroke-width="1"/></svg>`));
        });
    }

    /* ---------- 6. Marginalia doodles ---------- */
    const star = (cls) => `<svg class="nb-star ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.6 5.2L19 9l-4.3 3.3L16.3 18 12 14.9 7.7 18l1.6-5.7L5 9l5.4-.8z"/></svg>`;
    function doodles() {
        ['#browse-courses', '#academy-x', '#study-material', '#free-books', '#gamification'].forEach((sel, i) => {
            const h = $(`${sel} h2`); if (!h || h.classList.contains('nb-h2')) return; h.classList.add('nb-h2');
            h.insertAdjacentHTML('beforeend', `<svg class="nb-squig" viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 40 2, 70 12, 110 6 S 180 2, 220 8 S 300 12, 340 5 S 380 4, 398 8"/></svg>${star(i % 2 ? 'nb-star--r' : '')}`);
            whenIn(h, () => h.classList.add('is-in'));
        });
    }

    /* ---------- 7. Shelf land ---------- */
    function shelfLand() { watch($('#course-selection-container'), () => $$('.course-major-item').forEach((c) => { if (c.dataset.nbLand) return; c.dataset.nbLand = '1'; whenIn(c, () => c.classList.add('is-landed'), 0.35); })); }

    /* ---------- 8. Open-book modal header ---------- */
    function openBook() {
        const modal = $('#courseModal'); if (!modal) return;
        watch(modal, () => {
            const h2 = $('#courseModalContent h3, #courseModalContent h2'); const key = modal.dataset.course; if (!h2 || !key || $('.nb-openbook', modal)) return;
            const name = h2.textContent.trim(); const d = data()[name]; if (!d) return;
            const subjects = Object.values(d.groups || {}).flat().length; const groups = Object.keys(d.groups || {}).length;
            const short = (name.match(/\(([^)]+)\)/) || [, name])[1];
            h2.insertAdjacentHTML('beforebegin', `<div class="nb-openbook"><svg viewBox="0 0 360 130" fill="none" stroke="#111110" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M180 26c-30-14-80-16-150-10v88c70-6 120-4 150 10zM180 26c30-14 80-16 150-10v88c-70-6-120-4-150 10z" fill="#fff"/><path d="M180 26v88"/><path d="M30 104l150 10 150-10" /><path d="M30 110l150 12 150-12"/>
                <text x="105" y="62" text-anchor="middle" font-size="22" font-weight="800">${short.replace(/&/g, '&amp;')}</text><text x="105" y="82" text-anchor="middle" font-size="9" font-family="Inter, system-ui" fill="rgba(17,17,16,0.55)" letter-spacing="2" font-weight="600">COURSE</text>
                <text x="255" y="60" text-anchor="middle" font-size="26" font-weight="800" fill="var(--course, #111110)">${subjects}</text><text x="255" y="80" text-anchor="middle" font-size="9" font-family="Inter, system-ui" fill="rgba(17,17,16,0.55)" letter-spacing="2" font-weight="600">SUBJECTS · ${groups} GROUP${groups > 1 ? 'S' : ''}</text></svg></div>`);
            $('.nb-openbook svg', modal).style.setProperty('--course', getComputedStyle(modal).getPropertyValue('--course') || '#111110');
        });
        $$('.course-major-item').forEach(() => {});
        document.addEventListener('click', (e) => { if (e.target.closest('#closeCourseModalBtn, #courseModal .modal-backdrop')) $$('.nb-openbook', modal).forEach((n) => n.remove()); }, true);
    }

    /* ---------- 9–11. Book card extras ---------- */
    const condArt = {
        new: '<path d="M3 3h12l3 3v12H3z" fill="#fff"/><path d="M15 3v3h3M6 8h7M6 11h7M6 14h5"/><path d="M19 1l.6 1.4L21 3l-1.4.6L19 5l-.6-1.4L17 3l1.4-.6z" fill="#f5c542" stroke="none"/>',
        good: '<path d="M3 3h12l3 3v12H3z" fill="#fff"/><path d="M15 3v3h3M6 8h7M6 11h7M6 14h5"/><path d="M18 18l-4 0 4-4z" fill="#e5e5e0"/>',
        okay: '<path d="M3 3h12l3 3v12H3z" fill="#fff"/><path d="M6 8h7M6 11h7M6 14h5"/><path d="M18 18l-5 0 5-5z" fill="#e5e5e0"/><path d="M11 17l-3 1 1-3"/>',
        old: '<path d="M3 3h12l3 3v12H3z" fill="#fff"/><path d="M6 8h7M6 11h7"/><path d="M2 9h4v2H2zM2 13h4v2H2z" fill="#d6d3cc" stroke="none"/><path d="M13 16l4 2" /><path d="M18 18l-5 0 5-5z" fill="#e5e5e0"/>',
    };
    function bookCards() {
        const modal = $('#courseModal'); if (!modal) return;
        watch(modal, () => {
            $$('.nb-cond', modal).forEach((b) => { if (b.dataset.nb3) return; b.dataset.nb3 = '1'; const k = (b.textContent.trim().toLowerCase().match(/new|good|okay|old/) || ['good'])[0]; const svg = $('svg', b); if (svg) svg.innerHTML = condArt[k]; });
            $$('.font-roboto.text-4xl', modal).forEach((p) => { if (p.classList.contains('nb-price')) return; p.classList.add('nb-price'); p.insertAdjacentHTML('beforeend', '<small>campus price</small>');
                p.insertAdjacentHTML('afterend', '<div class="nb-meet"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>Hand-on delivery · meet anywhere on campus</div>'); });
        });
    }

    /* ---------- 14. Certificate ---------- */
    function certificate() {
        const box = $('#academy-x .counter-number')?.closest('div')?.parentElement; const free = box && $$('span', box).find((s) => /^free$/i.test(s.textContent.trim())); if (!free || $('.nb-cert', box)) return;
        free.insertAdjacentHTML('afterend', `<svg class="nb-cert" viewBox="0 0 46 34" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="paper"><rect x="6" y="3" width="38" height="26" rx="2" fill="rgba(255,255,255,0.12)"/><g class="lines"><path d="M12 11h26M12 16h20M12 21h14"/><circle cx="36" cy="22" r="3.5" fill="#f5c542" stroke="none"/></g></g><rect x="2" y="3" width="7" height="26" rx="3.5" fill="#f5c542" stroke="none"/><path d="M4 29l1.5 4 1.5-2 1.5 2 1.5-4" fill="#dc2626" stroke="none"/></svg>`);
    }

    /* ---------- 15. Learning path ---------- */
    function learningPath() {
        const grid = $('#platforms-grid'); if (!grid || $('.nb-path')) return; const host = grid.closest('[id$="-wrapper"]') || grid;
        const p = el('div', 'nb-path', `<svg viewBox="0 0 640 70" aria-hidden="true"><path class="rail draw" d="M30 50 C 160 50, 200 20, 320 24 S 500 60, 610 22"/>
            <g class="ms"><circle cx="30" cy="50" r="9" fill="#fff" stroke="#111110" stroke-width="1.6"/><circle cx="30" cy="50" r="3.5" fill="#111110"/><text x="30" y="18" text-anchor="middle">Beginner</text></g>
            <g class="ms"><circle cx="320" cy="24" r="9" fill="#fff" stroke="#111110" stroke-width="1.6"/><circle cx="320" cy="24" r="3.5" fill="#2563eb"/><text x="320" y="56" text-anchor="middle">Intermediate</text></g>
            <g class="ms"><circle cx="610" cy="22" r="9" fill="#111110" stroke="#111110" stroke-width="1.6"/><path d="M605 22l3.5 3.5L616 18" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><text x="610" y="52" text-anchor="middle">Pro</text></g></svg>`);
        host.insertAdjacentElement('beforebegin', p); whenIn(p, () => p.classList.add('is-in'));
    }

    /* ---------- 16. Globe (cobe WebGL) ---------- */
    async function globe() {
        const slot = $('.nbu__globe'); if (!slot || slot.dataset.cobe) return;
        slot.dataset.cobe = '1';
        const size = Math.min(slot.offsetWidth || 260, 320);
        const canvas = el('canvas', 'nb-globe-canvas');
        canvas.width = canvas.height = size * (window.devicePixelRatio || 1);
        canvas.style.cssText = `width:${size}px;height:${size}px;cursor:grab;display:block;margin:auto;border-radius:50%;`;
        slot.appendChild(canvas);

        let mod;
        try { mod = await import('https://esm.sh/cobe@0.6.3'); } catch (e) { return; }
        const createGlobe = mod.default;

        const markers = [
            { location: [28.6, 77.2], size: 0.06 },   // Delhi
            { location: [19.0, 72.8], size: 0.05 },   // Mumbai
            { location: [12.9, 77.6], size: 0.05 },   // Bangalore
            { location: [51.5, -0.1], size: 0.05 },   // London
            { location: [40.7, -74.0], size: 0.05 },  // New York
            { location: [35.6, 139.7], size: 0.04 },  // Tokyo
            { location: [48.8, 2.35], size: 0.04 },   // Paris
            { location: [-33.8, 151.2], size: 0.04 }, // Sydney
            { location: [55.7, 37.6], size: 0.04 },   // Moscow
            { location: [1.3, 103.8], size: 0.04 },   // Singapore
        ];

        let phi = 0, theta = 0.3, dragging = false, lastX = 0, lastY = 0, dPhi = 0, dTheta = 0;

        const g = createGlobe(canvas, {
            devicePixelRatio: window.devicePixelRatio || 1,
            width: canvas.width, height: canvas.height,
            phi, theta,
            dark: 0,
            diffuse: 1.5,
            mapSamples: 16000,
            mapBrightness: 10,
            baseColor: [1, 1, 1],
            markerColor: [0.3, 0.85, 0.45],
            glowColor: [0.94, 0.93, 0.91],
            markers,
            onRender(state) {
                if (!dragging) { phi += 0.004; dPhi *= 0.95; dTheta *= 0.95; }
                else { phi += dPhi; theta = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, theta + dTheta)); dPhi = 0; dTheta = 0; }
                state.phi = phi;
                state.theta = theta;
            },
        });

        canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.style.cursor = 'grabbing'; canvas.setPointerCapture(e.pointerId); });
        canvas.addEventListener('pointermove', (e) => { if (!dragging) return; dPhi = -(e.clientX - lastX) * 0.01; dTheta = (e.clientY - lastY) * 0.01; phi += dPhi; theta = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, theta + dTheta)); lastX = e.clientX; lastY = e.clientY; });
        canvas.addEventListener('pointerup', () => { dragging = false; canvas.style.cursor = 'grab'; });

        slot._cobeDestroy = () => g.destroy();
    }

    /* ---------- 17. Provider logo strip (real logos from course cards) ---------- */
    function logoStrip() {
        const grid = $('#ai-courses-grid'); const host = $('#ai-courses-heading'); if (!grid || !host || $('.nb-logos')) return;
        const seen = new Map(); $$('.course-card img[alt$="Logo"]', grid).forEach((img) => { const k = (img.alt || img.src).toLowerCase(); if (!seen.has(k) && img.src) seen.set(k, { src: img.getAttribute('src'), alt: img.alt.replace(/ logo$/i, '') }); });
        if (seen.size < 3) return;
        host.insertAdjacentHTML('afterend', `<div class="nb-logos"><span>Courses from</span>${Array.from(seen.values()).slice(0, 10).map((l) => `<img src="${l.src}" alt="${l.alt}" loading="lazy" onerror="this.remove()">`).join('')}</div>`);
    }

    /* ---------- 18. Subject cover art ---------- */
    const coverFor = (n = '') => { n = n.toLowerCase(); if (/math|stat|algebra/.test(n)) return 'grid'; if (/physic|chem|electro|quantum/.test(n)) return 'waves'; if (/bot|zoo|bio|micro|environment|life/.test(n)) return 'leaf'; if (/com|account|abst|eafm|badm|econom|finance|business|bba|management/.test(n)) return 'ledger'; if (/comput|bca|mca|program|it\b|software/.test(n)) return 'code'; if (/hindi|english|literature|sanskrit|history|philosoph|politic|socio|arts|\bb\.a/.test(n)) return 'rose'; return 'ink'; };
    function covers() {
        ['#studyMaterialModal', '#itemSelectionContent', '#courseModalContent'].forEach((sel) => watch($(sel), () => $$('.flow-btn, #itemSelectionContent button.w-full', $(sel) || document).forEach((b) => { if (b.dataset.nbCover || /back|←/i.test(b.textContent)) return; const t = b.textContent.trim(); if (t.length < 2 || /^\d{4}|^(sem|year)/i.test(t)) return; b.dataset.nbCover = coverFor(t); b.dataset.nbInitial = t.replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase(); })));
        watch(document.body, () => $$('.flow-btn:not([data-nb-cover]), .modal-overlay a.bg-gray-50.rounded-lg[target="_blank"]:not([data-nb-cover])').forEach((b) => { const t = b.textContent.trim(); if (/back|←/i.test(t) || t.length < 2 || /^\d{4}|^(sem|year)/i.test(t)) return; b.dataset.nbCover = coverFor(t); b.dataset.nbInitial = t.replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase(); }));
    }

    /* ---------- 19. Verified stamp ---------- */
    function stamp() { const b = $('#pyqBtn'); if (b && !$('.nb-stamp', b)) b.appendChild(el('span', 'nb-stamp', `Verified<small>${new Date().getFullYear()}</small>`)); }

    /* ---------- 20. Progress rings (localStorage) ---------- */
    function rings() {
        const KEY = 'nb-opened'; const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
        const types = { syllabusBtn: 'syllabus', pyqBtn: 'pyq', practicalsBtn: 'practical', notesBtn: 'notes', assignmentsBtn: 'assignment', projectsBtn: 'project' };
        let current = null;
        document.addEventListener('click', (e) => { const t = e.target.closest('#study-material-grid > button'); if (t) current = types[t.id] || t.id; const a = e.target.closest('a[href*=".pdf"], a[href*="drive.google"], a[href*="docs.google"], a[download]'); if (a && current) { const st = load(); st[current] = st[current] || {}; st[current][a.href] = 1; localStorage.setItem(KEY, JSON.stringify(st)); render(); } }, true);
        const render = () => { const st = load(); $$('#study-material-grid > button').forEach((b) => { const k = types[b.id] || b.id; const n = Object.keys(st[k] || {}).length; let r = $('.nb-ring', b); if (!n) { if (r) r.remove(); return; } if (!r) { r = el('div', 'nb-ring', '<svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="18"/><circle class="fg" cx="20" cy="20" r="18"/></svg><b></b>'); b.appendChild(r); } r.style.setProperty('--p', Math.min(1, n / 10)); $('b', r).textContent = n; r.dataset.tip = `${n} opened`; }); };
        render();
    }

    /* ---------- 21. Grain + dog-ear ---------- */
    function grain() { $$('#study-material-grid > button').forEach((b) => { if ($('.nb-grain', b)) return; b.appendChild(el('span', 'nb-grain')); b.appendChild(el('span', 'nb-ear')); }); }

    /* ---------- 26–27. Enamel pins + flames ---------- */
    const crown = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-1h14v1z"/></svg>';
    function pins() {
        $$('[id^="leaderboard"] span.rounded-full, [id^="top-3-section"] span.rounded-full').forEach((s) => {
            if (s.dataset.nb3) return; const t = s.textContent.trim();
            const m = t.match(/(\d+)\s*mo/i);
            if (/🔥/.test(t) || m) { s.dataset.nb3 = '1'; const n = m ? parseInt(m[1], 10) : 1; s.classList.add('nb-flame'); s.style.setProperty('--lvl', Math.min(5, n)); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 22c4 0 7-3 7-7 0-3-1.5-5-3-7-.3 2-1 3-2 3.5C14 8 13 4 9 2c.5 3-.5 5-2 7-1.5 2-2 3.5-2 6 0 4 3 7 7 7z"/><path d="M12 22c-2 0-3-1.5-3-3.5 0-1.5 1-2.5 2-4 .5 1.5 1.5 2 2 2 .5-1 .5-2 .3-3 1.2 1.2 1.7 2.5 1.7 4.5 0 2-1 4-3 4z" fill="#fff"/></svg>${n}mo streak`; return; }
            if (/emperor|king|royal|legend|champion|supporter/i.test(t) && !/new donor/i.test(t)) { s.dataset.nb3 = '1'; const tier = /emperor|legend/i.test(t) ? 'gold' : /king|champion/i.test(t) ? 'silver' : /royal/i.test(t) ? 'bronze' : 'ink'; s.classList.add('nb-pin', `nb-pin--${tier}`); s.innerHTML = crown + t.replace(/[\u{1F3C5}-\u{1F3C6}\u{1F947}-\u{1F949}\u{1F451}]/gu, '').trim(); }
        });
        $$('[id^="top-3-section-NEXBOOK"] p.font-playfair.font-black').forEach((p) => { if (p.dataset.nb3) return; p.dataset.nb3 = '1'; const t = p.textContent.trim(); const tier = /emperor|legend/i.test(t) ? 'gold' : /king|champion/i.test(t) ? 'silver' : /royal/i.test(t) ? 'bronze' : 'ink'; p.classList.add('nb-pin', `nb-pin--${tier}`); p.style.fontSize = '0.8rem'; p.style.letterSpacing = '0.08em'; p.innerHTML = crown + t; });
    }

    /* ---------- 31. Toast backpack ---------- */
    function toasts() {
        new MutationObserver((recs) => recs.forEach((r) => r.addedNodes.forEach((n) => { if (n.nodeType !== 1 || n.dataset.nbBag) return; const fixed = getComputedStyle(n).position === 'fixed'; if (!fixed || !/backpack/i.test(n.textContent)) return; n.dataset.nbBag = '1'; n.insertAdjacentHTML('afterbegin', '<svg class="nb-toast-bag" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path class="zip" d="M8 14h8"/><circle cx="16" cy="14" r="1" fill="#fff"/></svg>'); }))).observe(document.body, { childList: true });
    }

    /* ---------- 33. Ink-dot trail (hero only) ---------- */
    function trail() {
        const hero = $('#top'); if (!hero || !finePointer || reduceMotion) return; let last = 0;
        hero.addEventListener('mousemove', (e) => { const now = performance.now(); if (now - last < 45) return; last = now; const d = el('span', 'nb-trail'); d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 600); }, { passive: true });
    }

    /* ---------- 34. Install modal phone ---------- */
    function phone() {
        const box = $('#installAppModal .p-8'); if (!box || $('.nb-phone', box)) return;
        box.insertAdjacentHTML('afterbegin', `<svg class="nb-phone" viewBox="0 0 120 200" fill="none" stroke="#111110" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="14" y="6" width="92" height="188" rx="16" fill="#fff"/><rect x="22" y="20" width="76" height="160" rx="8" fill="#f4f3ef" stroke="none"/><rect x="44" y="10" width="32" height="5" rx="2.5" fill="#111110" stroke="none"/>
            <g stroke="none" fill="#e2e0d8"><rect x="30" y="30" width="16" height="16" rx="4"/><rect x="52" y="30" width="16" height="16" rx="4"/><rect x="74" y="30" width="16" height="16" rx="4"/><rect x="30" y="52" width="16" height="16" rx="4"/><rect x="74" y="52" width="16" height="16" rx="4"/></g>
            <g class="icon"><rect x="52" y="52" width="16" height="16" rx="4" fill="#111110" stroke="none"/><path d="M56 64v-8h1.5l5 5.5V56H64v8h-1.5l-5-5.5V64z" fill="#fff" stroke="none"/><path d="M55 66h10" stroke="#f5c542" stroke-width="1.2"/></g>
            <rect x="36" y="166" width="48" height="4" rx="2" fill="#111110" stroke="none"/></svg>`);
    }

    /* ---------- 35. Share card generator ---------- */
    async function makeCard({ name, title, books, rank }) {
        const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const x = c.getContext('2d');
        x.fillStyle = '#fbfbfa'; x.fillRect(0, 0, 1080, 1080); x.fillStyle = '#111110'; x.fillRect(0, 1040, 1080, 40);
        x.strokeStyle = 'rgba(17,17,16,0.08)'; x.lineWidth = 2; for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 90); x.lineTo(1080, i * 90); x.stroke(); }
        x.fillStyle = '#111110'; x.font = '600 30px Inter, system-ui'; x.fillText('NEXBOOK · LEADERBOARD', 80, 120);
        x.font = 'italic 800 170px "Playfair Display", Georgia, serif'; x.fillText(`#${rank}`, 80, 380);
        x.font = '800 76px "Playfair Display", Georgia, serif'; x.fillText(name, 80, 500);
        x.font = '600 40px Inter, system-ui'; x.fillStyle = 'rgba(17,17,16,0.65)'; x.fillText(`${title} · ${books} books donated`, 80, 570);
        x.fillStyle = '#f5c542'; x.fillRect(80, 620, 240, 14);
        x.fillStyle = '#111110'; x.font = '500 34px Inter, system-ui'; x.fillText('Give a book. Change a semester.', 80, 720);
        x.font = '700 34px Inter, system-ui'; x.fillText('nexbookai.com', 80, 960); x.font = '500 28px Inter, system-ui'; x.fillStyle = 'rgba(17,17,16,0.6)'; x.fillText(`${USERS} active students`, 80, 1005);
        return new Promise((res) => c.toBlob(res, 'image/png'));
    }
    function shareCards() {
        const orig = window.showProfileModalNEXBOOK; if (typeof orig !== 'function') return;
        window.showProfileModalNEXBOOK = async function (name, books, badgeName, rank, event) {
            const r = await orig.apply(this, arguments);
            const modal = $('#profile-modal-NEXBOOK'); const badge = $('#modal-badge-NEXBOOK'); if (!modal || !badge) return r;
            $$('.nb-share', modal).forEach((b) => b.remove());
            const btn = el('button', 'nb-share', '<svg viewBox="0 0 24 24"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 15V3M8 7l4-4 4 4"/></svg>Share my rank'); btn.type = 'button';
            btn.onclick = async () => { btn.textContent = 'Making card…'; const blob = await makeCard({ name, title: badgeName, books, rank }); const file = new File([blob], `nexbook-rank-${rank}.png`, { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My NEXBOOK rank', text: `I'm #${rank} on the NEXBOOK leaderboard — ${books} books donated. nexbookai.com` }); } catch {} }
                else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
                btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Card ready'; };
            badge.insertAdjacentElement('afterend', btn); return r;
        };
    }

    onReady(() => {
        splash(); proof(); note(); tears(); doodles(); shelfLand(); openBook(); bookCards(); certificate(); stamp(); rings(); grain(); pins(); toasts(); trail(); phone(); shareCards(); covers();
        const ax = $('#academy-x-content'); if (ax) watch(ax, () => { learningPath(); globe(); logoStrip(); });
        window.NB_PREMIUM3 = { makeCard };
    });
})();
