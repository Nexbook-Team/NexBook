/* ==========================================================================
   NEXBOOK — premium-v5.js  (navbar life, hero motion, ticker, resources, buy books)
   Presentation only. Never touches Firebase or existing handlers.
   ========================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const onReady = (fn) => (document.readyState === 'loading') ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
    const whenIn = (node, fn, threshold = 0.25) => { if (!('IntersectionObserver' in window) || document.hidden) { fn(); return; } const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold }); io.observe(node); };
    const watch = (t, fn) => { if (!t) return; let h; const run = () => { clearTimeout(h); h = setTimeout(fn, 60); }; new MutationObserver(run).observe(t, { childList: true, subtree: true }); run(); };
    const data = () => (typeof courseData !== 'undefined' ? courseData : (window.courseData || {}));

    /* ---------- 1a. Backpack icon with weight ---------- */
    function backpack() {
        const nav = $('#navbarI nav.hidden'); const auth = $('#authBtn'); if (!nav || !auth || $('.nb-bag')) return;
        const b = el('button', 'nb-bag', `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="strap" d="M9 7V5a3 3 0 0 1 6 0v2"/><path class="body" d="M6 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M8 14h8"/><circle cx="16" cy="14" r="0.8"/></svg><b>0</b>`);
        b.type = 'button'; b.title = 'My backpack'; b.setAttribute('aria-label', 'My backpack'); auth.insertAdjacentElement('beforebegin', b);
        b.addEventListener('click', () => { try { if (typeof renderBackpackModal === 'function') renderBackpackModal(window.currentUser); if (window.ModalManager) ModalManager.open('myBackpackModal'); } catch { $('#mobileProfileBtn')?.click(); } });
        let last = -1;
        const upd = () => { let n = 0; try { n = (JSON.parse(localStorage.getItem('NEXBOOKBackpack')) || []).length; } catch {} $('b', b).textContent = n > 9 ? '9+' : n; b.classList.toggle('has', n > 0); b.style.setProperty('--w', Math.min(n, 6)); if (last >= 0 && n > last) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } last = n; };
        upd(); setInterval(upd, 800); addEventListener('storage', upd);
        document.addEventListener('click', (e) => { if (e.target.closest('.add-to-backpack-btn, .remove-from-backpack-btn, #addToBackpackBtnFree')) setTimeout(upd, 120); }, true);
    }

    /* ---------- 1b. Scroll-aware ink underline ---------- */
    function inkUnderline() {
        const nav = $('#navbarI nav.hidden'); if (!nav) return; const links = $$('a[href^="#"]', nav); if (!links.length) return;
        const ink = el('span', 'nb-ink'); nav.appendChild(ink); let raf;
        const place = (a) => { if (!a) { ink.classList.remove('is-on'); return; } const r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect(); ink.style.left = `${r.left - nr.left + 10}px`; ink.style.width = `${Math.max(12, r.width - 20)}px`; ink.classList.add('is-on'); };
        const tick = () => { raf = null; let cur = null; links.forEach((a) => { const s = $(a.getAttribute('href')); if (s && s.getBoundingClientRect().top <= innerHeight * 0.4) cur = a; }); place(cur); };
        addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true }); addEventListener('resize', tick); tick();
        links.forEach((a) => { a.addEventListener('mouseenter', () => place(a)); a.addEventListener('mouseleave', tick); });
    }

    /* ---------- 2a. Sky by time (illustration mode) ---------- */
    function sky() {
        const hero = $('#top'); if (!hero) return; const h = new Date().getHours();
        const k = h < 6 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 20 ? 'evening' : 'night';
        document.documentElement.classList.add(`nb-sky-${k}`);
        $$('.nb-campus rect', hero).forEach((r) => { const w = +r.getAttribute('width'); if (w <= 50 && w >= 28) r.classList.add('win'); });
        const names = { night: 'Night on campus', morning: 'Good morning', day: 'Campus, daytime', evening: 'Golden hour' };
        hero.appendChild(el('span', 'nb-sky-tag', `${k === 'night' ? '🌙' : k === 'evening' ? '🌇' : '☀️'} ${names[k]}`));
    }

    /* ---------- 2b. Walking student loop ---------- */
    function walker() {
        const hero = $('#top'); if (!hero || $('.nb-walker') || reduceMotion) return;
        hero.appendChild(el('div', 'nb-walker', `<svg viewBox="0 0 54 90" aria-hidden="true"><circle cx="27" cy="12" r="8"/><path d="M22 6c3-4 9-4 12 0"/><path d="M27 20v30"/><path class="bag" d="M30 24h12a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H30z"/><path d="M27 26l-9 10M27 30l10 6" class="armA"/><path class="legA" d="M27 50l-8 28M19 78h-6"/><path class="legB" d="M27 50l9 28M36 78h6"/></svg>`));
    }

    /* ---------- 2c. Paper plane on CTA ---------- */
    function plane() {
        const cta = $('#top a.button-animation'); if (!cta || !finePointer || reduceMotion) return;
        const p = el('span', 'nb-plane', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2L15 22l-4-9-9-4z"/></svg>'); cta.appendChild(p);
        cta.addEventListener('mouseenter', () => { p.classList.remove('fly'); void p.offsetWidth; p.classList.add('fly'); });
    }

    /* ---------- 2d. Split-flap counter for 35,000+ ---------- */
    function flap() {
        const b = $('#top .nb-proof b'); if (!b || $('.nb-flap', b)) return; const text = b.textContent.trim(); // "35,000+"
        const chars = text.split(''); b.innerHTML = `<span class="nb-flap">${chars.map((c) => /\d/.test(c) ? `<span><i>0</i></span>` : `<span class="sep"><i>${c}</i></span>`).join('')}</span>`;
        const cells = $$('.nb-flap > span', b);
        whenIn(b, () => { chars.forEach((c, i) => { if (!/\d/.test(c)) return; const cell = cells[i], target = +c; let cur = 0; const step = () => { cell.classList.remove('flip'); void cell.offsetWidth; cell.classList.add('flip'); setTimeout(() => { $('i', cell).textContent = cur; }, 80); if (cur < target) { cur++; setTimeout(step, 90 + i * 12); } }; setTimeout(step, i * 140); }); }, 0.6);
    }

    /* ---------- 3. Ticker icons + peek ---------- */
    function ticker() {
        const items = $$('.nb-ticker__item'); if (!items.length) return;
        const ico = { book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h14"/>', brain: '<path d="M9 3a3 3 0 0 0-3 3v1a3 3 0 0 0-2 5 3 3 0 0 0 2 5v1a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM15 3a3 3 0 0 1 3 3v1a3 3 0 0 1 2 5 3 3 0 0 1-2 5v1a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/>', hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 0 1 4 0v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-6.5-3.3L3 14a2 2 0 0 1 3-2.5L8 14"/>', cap: '<path d="M22 10L12 5 2 10l10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>', users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20a5 5 0 0 1 6-5"/>' };
        const targets = [[/thinkly/i, 'brain', '#thinkly-ai-hero'], [/academyx/i, 'cap', '#academy-x'], [/free books/i, 'hand', '#free-books'], [/sell/i, 'book', '#sellBookBtnHero'], [/active students/i, 'users', '#gamification']];
        items.forEach((it) => { const t = it.textContent; const m = targets.find(([re]) => re.test(t)) || [null, 'book', '#study-material']; const dot = $('.nb-ticker__dot', it); if (dot) dot.outerHTML = `<svg class="nb-ticker__ico" viewBox="0 0 24 24">${ico[m[1]]}</svg>`; it.dataset.go = m[2]; it.appendChild(el('span', 'go', 'Open →')); });
        $('.nb-ticker')?.addEventListener('click', (e) => { const it = e.target.closest('.nb-ticker__item'); if (!it) return; const t = $(it.dataset.go); if (!t) return; if (t.id === 'sellBookBtnHero' || t.id === 'thinkly-ai-hero') { (t.id === 'thinkly-ai-hero' && window.openThinklyChat) ? window.openThinklyChat() : t.click(); return; } t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    }

    /* ---------- 4. Free Resources: hold-to-flip back-face + first-open confetti ---------- */
    function resources() {
        const KEY = 'nb-last-open'; const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
        const tiles = $$('[id^="freeResource"], #pgComingSoonBtn'); if (!tiles.length) return;
        const label = (t) => ($('span:not(.nb-fr):not(.nb-hold):not(.nb-fr-back)', t)?.textContent || t.id).trim();
        tiles.forEach((t) => {
            const back = el('div', 'nb-fr-back'); const hold = el('span', 'nb-hold', '<i></i>'); t.appendChild(back); t.appendChild(hold);
            const render = () => { const st = load()[t.id]; back.innerHTML = st ? `<b>Last opened</b><span>${st.what}</span><small>${new Date(st.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${st.count}× this month</small>` : `<b>${label(t)}</b><span>Not opened yet</span><small>Tap to start</small>`; };
            render(); let timer, held = false;
            const down = () => { held = false; t.classList.add('holding'); timer = setTimeout(() => { held = true; t.classList.remove('holding'); t.classList.toggle('is-back'); }, 600); };
            const up = () => { clearTimeout(timer); t.classList.remove('holding'); };
            t.addEventListener('pointerdown', down); t.addEventListener('pointerup', up); t.addEventListener('pointerleave', up); t.addEventListener('pointercancel', up);
            t.addEventListener('click', (e) => { if (held) { e.preventDefault(); e.stopImmediatePropagation(); held = false; return; } if (t.classList.contains('is-back')) { t.classList.remove('is-back'); e.preventDefault(); e.stopImmediatePropagation(); return; }
                const st = load(); const prev = st[t.id]; st[t.id] = { what: label(t), at: Date.now(), count: (prev && new Date(prev.at).getMonth() === new Date().getMonth() ? prev.count : 0) + 1 }; localStorage.setItem(KEY, JSON.stringify(st)); render();
                if (!sessionStorage.getItem('nb-conf-' + t.id) && !reduceMotion) { sessionStorage.setItem('nb-conf-' + t.id, '1'); const bits = el('span', 'nb-bits'); const cols = ['#f5c542', '#2563eb', '#16a34a', '#ef4444', '#111110', '#a855f7']; cols.forEach((c, i) => { const b = el('i'); b.style.background = c; b.style.setProperty('--dx', `${(i - 2.5) * 22}px`); b.style.setProperty('--dy', `${-40 - (i % 3) * 18}px`); b.style.animationDelay = `${i * 0.04}s`; bits.appendChild(b); }); t.appendChild(bits); setTimeout(() => bits.remove(), 1400); }
            }, true);
        });
    }

    /* ---------- 5. Buy Books: dust motes, popular badge, page-curl, price swing ---------- */
    function buyBooks() {
        const pop = () => { const d = data(); const counts = Object.entries(d).map(([n, v]) => [n, Object.values(v.groups || {}).flat().length]).sort((a, b) => b[1] - a[1]); return new Set(counts.slice(0, 2).map(([n]) => n)); };
        watch($('#course-selection-container'), () => { const top = pop(); $$('.course-major-item').forEach((c, i) => { if (c.dataset.nb5) return; c.dataset.nb5 = '1'; const card = c.firstElementChild; if (!card) return;
            if (!reduceMotion) { const dust = el('span', 'nb-dust'); for (let k = 0; k < 4; k++) { const m = el('i'); m.style.setProperty('--x', `${15 + ((k * 23 + i * 11) % 70)}%`); m.style.setProperty('--y', `${30 + ((k * 31 + i * 7) % 50)}%`); m.style.setProperty('--d', `${8 + k * 2}s`); m.style.setProperty('--s', `${-k * 2.3}s`); dust.appendChild(m); } card.appendChild(dust); }
            if (top.has(c.dataset.major)) card.appendChild(el('span', 'nb-popular', '<svg viewBox="0 0 24 24"><path d="M12 22c4 0 7-3 7-7 0-3-1.5-5-3-7-.3 2-1 3-2 3.5C14 8 13 4 9 2c.5 3-.5 5-2 7-1.5 2-2 3.5-2 6 0 4 3 7 7 7z"/></svg>Popular on campus'));
        }); });
        const content = $('#courseModalContent'); if (content) { let lastKey = ''; new MutationObserver(() => { const first = content.firstElementChild; if (!first) return; const key = first.textContent.slice(0, 60); if (key === lastKey) return; lastKey = key; first.classList.remove('nb-page-in'); void first.offsetWidth; first.classList.add('nb-page-in'); }).observe(content, { childList: true }); }
        watch($('#courseModal'), () => $$('.nb-price:not([data-nb-swing])').forEach((p) => { p.dataset.nbSwing = '1'; whenIn(p, () => p.classList.add('swing'), 0.5); }));
    }

    onReady(() => { backpack(); inkUnderline(); sky(); walker(); plane(); setTimeout(ticker, 200); resources(); buyBooks(); });
})();
