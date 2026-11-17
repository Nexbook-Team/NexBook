/* ==========================================================================
   NEXBOOK — premium-intro.js · "Welcome to campus" first-visit experience
   5 scenes + coach marks + personalisation hooks. Presentation only.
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
    const LS = { get: (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return localStorage.getItem(k) ?? d; } }, set: (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)) };
    const COURSES = [['sci', 'B.Sc.', '#2563eb', ['Physics', 'Chemistry', 'Maths', 'Zoology', 'Botany', 'Stats', 'CS']], ['arts', 'B.A.', '#c2410c', ['History', 'English', 'Hindi', 'Pol. Sci', 'Socio', 'Psych', 'Geo']], ['com', 'B.Com', '#047857', ['ABST', 'EAFM', 'BADM', 'Accounts', 'Law', 'Econ', 'Tax']], ['bca', 'BCA', '#7c3aed', ['C / C++', 'Java', 'DBMS', 'Web', 'OS', 'Python', 'DSA']], ['bba', 'BBA', '#b45309', ['HR', 'Finance', 'Marketing', 'Law', 'Econ', 'Ops', 'Stats']], ['pg', 'PG', '#0f172a', ['Thesis', 'Research', 'Papers', 'Stats', 'Theory', 'Seminar', 'Viva']]];
    const words = (t) => t.split(' ').map((w, i) => `<span class="w"><i style="transition-delay:${0.06 * i}s">${w}</i></span>`).join(' ');
    const L = 'stroke="#111110" fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';

    /* ---------- SVG scenes ---------- */
    const campus = () => `<svg class="nbi-draw" viewBox="0 0 1200 520" aria-hidden="true">
        <g class="stars">${Array.from({ length: 26 }, (_, i) => `<circle class="star" cx="${(i * 137) % 1180 + 10}" cy="${(i * 71) % 150 + 10}" r="${1 + (i % 3) * 0.5}" fill="#fff" stroke="none"/>`).join('')}</g>
        <g class="l1"><path d="M0 480h1200"/><ellipse cx="600" cy="488" rx="520" ry="14"/></g>
        <g class="l2"><path d="M180 470V300l120-70 120 70v170" class="fill"/><path d="M180 300h240M300 230v-40l30 14"/><path d="M210 330h40v40h-40zM260 330h40v40h-40zM210 390h40v40h-40zM260 390h40v40h-40zM330 330h40v40h-40zM330 390h40v40h-40z" class="win"/><path d="M290 470v-60h40v60"/><text x="300" y="292" text-anchor="middle" font-family="Inter, system-ui" font-size="11" font-weight="600" letter-spacing="2" fill="#111110" stroke="none" opacity=".6">LIBRARY</text></g>
        <g class="l3"><path d="M520 470V340h260v130" class="fill"/><path d="M500 340l150-60 150 60"/><path d="M545 360h30v34h-30zM600 360h30v34h-30zM655 360h30v34h-30zM710 360h30v34h-30zM545 410h30v34h-30zM710 410h30v34h-30z" class="win"/><path d="M630 470v-50h40v50"/><circle cx="650" cy="300" r="16"/><path d="M650 291v9l6 4"/></g>
        <g class="l4"><path d="M900 470V380h220v90" class="fill"/><path d="M890 380h240M930 350h160l-10 30H940z"/><path d="M920 400h26v26h-26zM960 400h26v26h-26zM1000 400h26v26h-26zM1040 400h26v26h-26zM1080 400h26v26h-26z" class="win"/><path d="M1000 470v-32h30v32"/><text x="1010" y="344" text-anchor="middle" font-family="Inter, system-ui" font-size="11" font-weight="600" letter-spacing="2" fill="#111110" stroke="none" opacity=".6">CANTEEN</text></g>
        <g class="l5"><path d="M80 470v-90M80 380c-30-10-40-50-10-70 10-30 60-30 70 0 30 20 20 60-10 70"/><path d="M860 470v-70M860 400c-24-8-32-40-8-56 8-24 48-24 56 0 24 16 16 48-8 56"/>
            <g class="swap"><circle cx="440" cy="400" r="10"/><path d="M440 410v40M440 425l-14 10M440 425l16 8M440 450l-8 20M440 450l8 20"/><rect x="452" y="426" width="16" height="12" rx="2" class="fill" style="--f:#2563eb"/></g><circle cx="500" cy="400" r="10"/><path d="M500 410v40M500 425l-16 8M500 450l-8 20M500 450l8 20"/>
            <g><rect x="1140" y="436" width="40" height="8" rx="2"/><circle cx="1160" cy="410" r="9"/><path d="M1160 419v17M1160 428l-12 4M1160 428l12 4"/><g class="page"><path d="M1166 432h14v10h-14z" class="fill"/></g></g></g>
        <g class="cyc"><g transform="translate(-30,-34)"><circle class="wheel" cx="12" cy="26" r="10"/><circle class="wheel" cx="48" cy="26" r="10"/><path d="M12 26l12-16h16l8 16M24 10l-4-6h8M30 10l6 16"/><circle cx="34" cy="-2" r="5"/><path d="M34 3v10l-8 4M34 8l8 2"/></g></g></svg>`;

    const lamp = () => `<svg viewBox="0 0 90 90" aria-hidden="true"><path class="beam" d="M30 30L8 90h74L60 30z"/><path d="M28 28h34l-6-16H34z"/><path d="M45 28v40M30 68h30"/><circle cx="45" cy="12" r="3"/></svg>`;
    const skyline = () => { let x = 0, s = 11, out = ''; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; while (x < 1440) { const w = 40 + r() * 80, h = 30 + r() * 90; let wins = ''; for (let i = 0; i < Math.floor(h / 16); i++) for (let c = 0; c < Math.floor(w / 16); c++) if (r() > 0.4) wins += `<rect class="win" x="${(x + 6 + c * 16) | 0}" y="${(140 - h + 8 + i * 16) | 0}" width="6" height="7" fill="#f5c542"/>`; out += `<rect x="${x | 0}" y="${(140 - h) | 0}" width="${w | 0}" height="${h | 0}" fill="#1b1b1a"/>${wins}`; x += w + 6 + r() * 14; } return `<svg viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`; };

    const CARDS = [['Summarise my notes', 'Paste a chapter, get the gist', '<path d="M6 4h9l5 5v11H6z"/><path d="M15 4v5h5M9 13h8M9 17h5"/>'], ['Make a 10-question quiz', 'From any topic, instantly', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><circle cx="11.5" cy="17" r=".6"/>'], ['Explain like I\'m in first year', 'Simple words, real examples', '<path d="M12 3l9 5-9 5-9-5z"/><path d="M7 11v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/>'], ['Plan my revision', '7-day schedule before exams', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2 2 4-4"/>']];

    /* ---------- Scene 04 · handoff diorama (senior → you) ---------- */
    const handoff = () => `<svg viewBox="0 0 640 300" aria-hidden="true" ${L}>
        <defs><linearGradient id="nbiSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf3ff"/><stop offset="1" stop-color="#eaf3ff" stop-opacity="0"/></linearGradient></defs>
        <rect x="0" y="0" width="640" height="262" rx="24" fill="url(#nbiSky)" stroke="none"/>
        <g class="sun"><circle cx="560" cy="48" r="18" fill="#fde68a" stroke="#f5c542"/><g stroke="#f5c542" opacity=".8"><path d="M560 18v-8M560 86v-8M530 48h-8M598 48h-8M539 27l-6-6M587 75l-6-6M539 69l-6 6M587 21l-6 6"/></g></g>
        <g class="cloud c1" opacity=".9"><path d="M60 70a14 14 0 0 1 26-6 18 18 0 0 1 34 4 12 12 0 0 1 20 8H56a10 10 0 0 1 4-6z" fill="#fff"/></g>
        <g class="cloud c2" opacity=".9"><path d="M330 44a12 12 0 0 1 22-5 15 15 0 0 1 28 3 10 10 0 0 1 16 7h-72a8 8 0 0 1 6-5z" fill="#fff"/></g>
        <g class="birds" opacity=".7"><path d="M420 70q5-5 10 0M430 66q5-5 10 0M412 80q4-4 8 0"/></g>
        <g class="bldg" opacity=".9"><path d="M150 262V150h340v112" fill="#fff"/><path d="M140 150h360M270 150l50-36 50 36"/><rect x="300" y="110" width="40" height="40" fill="#fff"/><path d="M300 110l20-18 20 18"/><circle cx="320" cy="132" r="9" fill="#fff"/><path d="M320 126v6l4 3"/><path d="M320 92v-22l14 6-14 6"/>
            <g class="wins">${[170,210,250,390,430,470].map((x)=>`<rect x="${x}" y="168" width="22" height="26" fill="#e0ecff"/><rect x="${x}" y="210" width="22" height="26" fill="#e0ecff"/>`).join('')}</g>
            <path d="M290 262v-54a30 30 0 0 1 60 0v54" fill="#fff"/><path d="M320 208v54"/><text x="320" y="250" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="9" font-weight="700" letter-spacing="2" stroke="none" fill="rgba(17,17,16,.6)">NEXBOOK COLLEGE</text></g>
        <g class="steps" opacity=".8"><path d="M270 262h100M262 270h116M254 278h132"/></g>
        <path d="M0 280h640" opacity=".5"/><path d="M0 278c120 8 240 8 360 0s200-6 280 0" fill="#eef3e6" stroke="none"/>
        <g class="tree" opacity=".95"><path d="M60 280v-70"/><circle cx="60" cy="180" r="34" fill="#dcefd6"/><circle cx="38" cy="196" r="22" fill="#e6f4e0"/><circle cx="84" cy="194" r="24" fill="#e6f4e0"/></g>
        <g class="tree r" opacity=".95"><path d="M590 280v-56"/><circle cx="590" cy="200" r="28" fill="#dcefd6"/><circle cx="572" cy="214" r="18" fill="#e6f4e0"/><circle cx="610" cy="212" r="20" fill="#e6f4e0"/></g>
        <g class="bench" opacity=".8"><path d="M470 262h60M470 256h60v6M474 262v12M526 262v12M476 250h48"/></g>
        <g class="flag"><path d="M120 280v-90"/><path class="fl" d="M120 190h30l-6 8 6 8h-30z" fill="#2563eb" stroke="#111110"/></g>
        <path class="route" d="M130 268 C 180 140, 260 130, 300 142" stroke="#2563eb" stroke-width="1.6" opacity=".7"/>
        <g class="senior"><circle cx="230" cy="116" r="16" fill="#fff"/><path d="M216 110c4-10 24-10 28 0"/><path d="M224 118c2 2 10 2 12 0"/><path d="M230 132v80M230 212l-18 70M230 212l18 70M212 282h-10M248 282h10"/><path d="M230 144l-20 40"/><path d="M218 150h24v50h-24z" fill="#fff" opacity=".9"/>
            <g class="arm"><path d="M230 144l30 14 14-10"/><g class="sbook"><rect x="266" y="136" width="22" height="30" rx="2" fill="#2563eb" stroke="#111110"/><path d="M271 144h12M271 151h12M271 158h8" stroke="#fff"/></g></g>
            <text x="230" y="296" text-anchor="middle" font-family="Inter, system-ui" font-size="8" font-weight="600" letter-spacing="2" stroke="none" fill="rgba(17,17,16,.55)">SENIOR</text></g>
        <g class="junior"><circle cx="400" cy="120" r="16" fill="#fff"/><path d="M386 114c4-10 24-10 28 0"/><path d="M394 122c2 2 10 2 12 0"/><path d="M400 136v76M400 212l-18 70M400 212l18 70M382 282h-10M418 282h10"/><path d="M400 148l22 36"/><path d="M388 154h24v48h-24z" fill="#fff" opacity=".9"/>
            <path d="M404 140h18a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4h-18z" fill="#f5c542" stroke="#111110"/>
            <g class="arm"><path d="M400 148l-28 14-14-8"/><g class="jbook"><rect x="348" y="138" width="22" height="30" rx="2" fill="#2563eb" stroke="#111110"/><path d="M353 146h12M353 153h12M353 160h8" stroke="#fff"/></g></g>
            <text x="400" y="296" text-anchor="middle" font-family="Inter, system-ui" font-size="8" font-weight="600" letter-spacing="2" stroke="none" fill="rgba(17,17,16,.55)">YOU</text></g>
        <g class="hbook"><rect x="-11" y="-15" width="22" height="30" rx="2" fill="#2563eb" stroke="#111110"/><path d="M-6 -7h12M-6 0h12M-6 7h8" stroke="#fff"/></g>
        <g class="spark"><path d="M316 86l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f5c542" stroke="none"/><path d="M338 72l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#f5c542" stroke="none"/><path d="M296 74l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#2563eb" stroke="none"/></g>
        <g class="tag"><path d="M120 30h110l14 14-14 14H120z" fill="#fff" stroke="#111110" stroke-width="1.5"/><circle cx="130" cy="44" r="3"/><text x="146" y="40" font-family="Inter, system-ui" font-size="9" stroke="none" fill="rgba(17,17,16,.5)" text-decoration="line-through">₹850</text><text x="176" y="49" font-family="Playfair Display, Georgia, serif" font-size="17" font-weight="800" stroke="none" fill="#111110">₹400</text><text x="146" y="52" font-family="Inter, system-ui" font-size="6" letter-spacing="1" stroke="none" fill="rgba(17,17,16,.5)">CAMPUS</text></g>
        <g class="stamp"><rect x="440" y="100" width="150" height="48" rx="6" fill="rgba(255,255,255,.85)" stroke="#dc2626" stroke-width="2.5"/><text x="515" y="120" text-anchor="middle" font-family="Inter, system-ui" font-size="11" font-weight="800" letter-spacing="2" stroke="none" fill="#dc2626">PAY ON HAND</text><text x="515" y="136" text-anchor="middle" font-family="Inter, system-ui" font-size="8" font-weight="700" letter-spacing="2" stroke="none" fill="#dc2626">FREE CAMPUS DELIVERY</text></g></svg>`;

    const mg = (t, x, y, arrow = true) => `<span class="mg" style="left:${x};top:${y}">${t}${arrow ? '<svg viewBox="0 0 40 30"><path d="M4 4c10 2 22 10 30 22M34 26l-8-1M34 26l1-8"/></svg>' : ''}</span>`;

    /* ---------- Build the Handbook ---------- */
    function build() {
        const state = { course: LS.get('nb-course'), year: LS.get('nb-year'), name: LS.get('nb-name') || '' };
        const night = false;
        const root = el('div'); root.id = 'nb-intro'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Welcome to NEXBOOK'); root.tabIndex = -1;
        const page = (side, inner, no) => `<div class="pg ${side}">${inner}<span class="pno">${no}</span>${side === 'right' ? '<span class="dog" title="Drag to turn"></span>' : ''}</div>`;
        const spreads = [
            { cls: `nbi-s1 ${night ? 'is-night' : ''}`, left: `<div class="art"><div class="nbi-layer" data-depth="12">${campus()}</div></div>${mg('our campus ↘', '8%', '8%', false)}`, right: `<div class="copy"><div class="nbi-kicker"><i></i>Chapter one</div><h2>${words('A campus in your pocket.')}</h2><p class="lead">Books, notes, past papers and an AI tutor — built by students, for 44,000+ of them.</p><span class="nbi-note">Everything you'd borrow from a senior. In one place.</span></div>${mg('start here', '66%', '14%')}` },
            { cls: 'nbi-s2', left: `<div class="art"><div class="nbi-shelf">${COURSES.map(([k, n, c, subs]) => `<div class="nbi-row" data-k="${k}" style="--course:${c}"><span class="lbl">${n}</span>${subs.map((s) => `<i class="sp"><span>${s}</span></i>`).join('')}</div>`).join('')}<div class="nbi-lamp">${lamp()}</div></div></div>`, right: `<div class="copy"><div class="nbi-kicker"><i></i>Chapter two</div><h2>${words('Which shelf is yours?')}</h2><p class="lead">Pick your course and year. We'll put your books, syllabus and past papers front and centre.</p><div class="nbi-years"><span>Year</span><button class="nbi-pin" data-y="1" type="button">I</button><button class="nbi-pin" data-y="2" type="button">II</button><button class="nbi-pin" data-y="3" type="button">III</button></div><div class="nbi-picked"></div></div>` },
            { cls: 'nbi-s3', left: `<div class="art"><div class="nbi-orbit"><div class="nbi-glow"></div><div class="nbi-bot"><div class="screen"><svg viewBox="0 0 90 34"><path class="eye" d="M8 26C14 10 26 10 32 26"/><path class="eye" d="M58 26C64 10 76 10 82 26"/></svg></div></div>${CARDS.map(([t, s, p], i) => `<div class="nbi-card" style="--a:${i * 90}deg" data-q="${t}"><svg viewBox="0 0 24 24">${p}</svg><span><b>${t}</b><small>${s}</small></span></div>`).join('')}</div></div>`, right: `<div class="copy"><div class="nbi-kicker"><i></i>Chapter three</div><h2>${words('Meet Thinkly, your study partner.')}</h2><p class="lead">Ask anything about your syllabus. It reads, summarises and quizzes you — in English or Hinglish.</p><div class="nbi-chat"><div class="u">Explain Ohm's law in two lines</div><div class="a"><span class="t"></span><span class="cur"></span></div></div></div>` },
            { cls: 'nbi-s4', left: `<div class="art"><div class="nbi-layer" data-depth="8">${handoff()}</div></div>`, right: `<div class="copy"><div class="nbi-kicker"><i></i>Chapter four</div><h2>${words('Books travel from seniors to you.')}</h2><p class="lead">Half the price. Hand-delivered on campus. Pay only when you're holding it.</p><span class="nbi-note">No courier. No waiting. Just a meet-up at the library steps.</span></div>${mg('thanks, bhaiya!', '60%', '10%', false)}` },
            { cls: 'nbi-s5', left: `<div class="art"><div class="nbi-id" tabindex="0" aria-label="Your NEXBOOK card"><div class="front"><div class="stripe"><img alt="" src=""></div><div class="info"><span class="k">Student</span><div class="nm hand"></div><div class="row"><div><span class="k">Course</span><b class="c">—</b></div><div><span class="k">Year</span><b class="y">—</b></div></div><div class="mem"><div><span class="k">Member</span><b>#39,0${String(Math.floor(Math.random() * 90) + 10)}</b></div><span class="nbi-holo"></span></div></div></div><div class="back"><span class="k">Quick start</span><div class="q" data-go="buy"><svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>Find my books</div><div class="q" data-go="pyq"><svg viewBox="0 0 24 24"><path d="M6 4h9l5 5v11H6z"/><path d="M15 4v5h5M9 13h8M9 17h5"/></svg>Open past papers</div><div class="q" data-go="ai"><svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/></svg>Ask Thinkly</div><div class="bar"></div></div><span class="nbi-flipHint">Tap card to flip</span></div></div><div class="sky">${skyline()}</div>`, right: `<div class="copy"><div class="nbi-kicker"><i></i>Last page</div><h2>${words("You're in.")}</h2><p class="lead">Your shelf is set and Thinkly is ready. Welcome to campus.</p><div class="nbi-name"><input type="text" maxlength="24" placeholder="Your name (optional)" autocomplete="given-name" value="${state.name.replace(/"/g, '&quot;')}"></div><button class="nbi-cta" type="button">Enter NEXBOOK<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>` },
        ];
        root.innerHTML = `
            <div class="nbi-brand"><svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h14"/></svg>NEXBOOK</div>
            <button class="nbi-skip" type="button">Skip intro</button>
            <div class="nbi-ribbon" aria-hidden="true"></div>
            <div class="nbi-dots" aria-hidden="true">${'<i></i>'.repeat(5)}</div>
            <div class="nbi-count" aria-hidden="true"><b>01</b> / 05</div>
            <span class="nbi-hint">Drag the corner · swipe · arrow keys</span>
            <div class="nbi-nav"><button class="prev" type="button" disabled><svg viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Back</button><button class="next" type="button">Turn the page<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
            <div class="nbb-desk"><div class="nbb-book">
                <div class="nbb-edge l" style="--w:0px"></div><div class="nbb-edge r" style="--w:14px"></div>
                ${spreads.map((s, i) => `<section class="nbi-scene ${s.cls}" data-i="${i}">${page('left', s.left, i * 2 + 1)}${page('right', s.right, i * 2 + 2)}</section>`).join('')}
                <div class="nbb-spine"></div><div class="nbb-floor-shadow"></div>
                <div class="nbb-cover-left"></div>
                <div class="nbb-cover"><div class="face front"><div class="nbb-title"><div class="emb">NEXBOOK</div><div class="sub">A Student's Handbook</div><svg class="orn" viewBox="0 0 120 26"><path d="M4 13h38M78 13h38M60 4l5 9-5 9-5-9z"/><path d="M48 13h6M66 13h6"/></svg><span class="ed">First edition · 44,000 readers</span></div><span class="bm"></span></div><div class="face back"></div></div>
            </div></div>`;
        document.body.appendChild(root); document.documentElement.style.overflow = 'hidden';
        const book = $('.nbb-book', root), scenes = $$('.nbi-scene', root), dots = $$('.nbi-dots i', root), count = $('.nbi-count b', root), ribbon = $('.nbi-ribbon', root), prevB = $('.nbi-nav .prev', root), nextB = $('.nbi-nav .next', root), edgeL = $('.nbb-edge.l', root), edgeR = $('.nbb-edge.r', root);
        let cur = 0, busy = true;
        const activate = (i) => { cur = i; scenes.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.classList.remove('is-under', 'is-in'); }); void scenes[i].offsetWidth; scenes[i].classList.add('is-in'); dots.forEach((d, k) => d.classList.toggle('is-on', k === i)); count.textContent = String(i + 1).padStart(2, '0'); ribbon.style.setProperty('--p', i / 4); prevB.disabled = i === 0; nextB.style.opacity = i === 4 ? '0' : '1'; nextB.style.pointerEvents = i === 4 ? 'none' : 'auto'; edgeL.style.setProperty('--w', `${i * 4}px`); edgeR.style.setProperty('--w', `${14 - i * 3}px`); if (i === 0) setTimeout(() => scenes[0].classList.add('is-lit'), 2400); if (i === 2) typewriter(); if (i === 4) buildCard(); };
        const wrapClone = (pg) => { const scene = pg.closest('.nbi-scene'); const w = el('div', `nbb-clone ${scene ? scene.className.replace(/is-active|is-under|is-in/g, '') : ''} is-in`); w.appendChild(pg.cloneNode(true)); return w; };
        const leafFor = (frontPg, backPg) => { const leaf = el('div', 'nbb-leaf'); const f = el('div', 'face front'), b = el('div', 'face back'); f.appendChild(wrapClone(frontPg)); f.appendChild(el('span', 'shade')); b.appendChild(wrapClone(backPg)); b.appendChild(el('span', 'shade')); leaf.append(f, b); $$('.dog, .nbi-flipHint', leaf).forEach((d) => d.remove()); $$('input', leaf).forEach((i) => { i.disabled = true; }); return leaf; };
        const turn = (dir) => {
            const to = cur + dir; if (busy || to < 0 || to > 4) return; busy = true; book.classList.add('turning');
            const from = scenes[cur], next = scenes[to]; next.classList.add('is-under');
            const isMobile = innerWidth <= 860;
            let leaf; if (dir > 0) { leaf = leafFor($(isMobile ? '.pg.left' : '.pg.right', from), $(isMobile ? '.pg.right' : '.pg.left', next)); leaf.classList.add('turn'); } else { leaf = leafFor($(isMobile ? '.pg.left' : '.pg.right', next), $(isMobile ? '.pg.right' : '.pg.left', from)); leaf.classList.add('back'); }
            // hide the real pages the leaf stands in for
            if (dir > 0) { $(isMobile ? '.pg.left' : '.pg.right', from).style.visibility = 'hidden'; $(isMobile ? '.pg.right' : '.pg.left', next).style.visibility = 'hidden'; from.style.zIndex = 2; next.style.zIndex = 1; if (isMobile) { $('.pg.right', from).style.visibility = 'hidden'; } }
            else { $(isMobile ? '.pg.left' : '.pg.right', next).style.visibility = 'hidden'; $(isMobile ? '.pg.right' : '.pg.left', from).style.visibility = 'hidden'; next.style.zIndex = 2; from.style.zIndex = 1; if (isMobile) { $('.pg.right', from).style.visibility = 'hidden'; } }
            book.appendChild(leaf);
            setTimeout(() => { leaf.remove(); $$('.pg', root).forEach((p) => { p.style.visibility = ''; }); scenes.forEach((s) => { s.style.zIndex = ''; }); book.classList.remove('turning'); book.style.setProperty('--ty', '0deg'); activate(to); busy = false; }, reduceMotion ? 50 : 1150);
        };
        nextB.addEventListener('click', () => turn(1)); prevB.addEventListener('click', () => turn(-1));
        root.addEventListener('keydown', (e) => { if (e.target.closest('input, textarea')) { if (e.key === 'Escape') finish(false); return; } if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); turn(1); } if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); turn(-1); } if (e.key === 'Escape') finish(false); });
        $('.nbi-skip', root).addEventListener('click', () => finish(false));
        // dog-ear drag + swipe
        let sx = null, sy = null, dragging = false;
        book.addEventListener('pointerdown', (e) => { if (e.target.closest('input, button, .nbi-row, .nbi-card, .nbi-id, .nbi-pin')) return; sx = e.clientX; sy = e.clientY; dragging = !!e.target.closest('.dog'); }, { passive: true });
        addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; const isMobile = innerWidth <= 860; const d = isMobile ? -dy : -dx; if (Math.abs(d) > (dragging ? 40 : 70) && Math.abs(isMobile ? dy : dx) > Math.abs(isMobile ? dx : dy)) turn(d > 0 ? 1 : -1); dragging = false; }, { passive: true });
        book.addEventListener('wheel', (e) => { if (busy) return; if (Math.abs(e.deltaY) > 40) turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
        // parallax tilt of the whole book + layers + eyes + holo
        if (finePointer && !reduceMotion) root.addEventListener('mousemove', (e) => { const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; $$('.nbi-layer', root).forEach((l) => { const d = +l.dataset.depth || 10; l.style.transform = `translate(${(-x * d).toFixed(1)}px, ${(-y * d).toFixed(1)}px)`; }); $$('.nbi-bot .eye', root).forEach((p) => { p.style.setProperty('--ey', `${y * 6}px`); p.style.transform = `translate(${x * 10}px, ${y * 6}px)`; }); const h = $('.nbi-holo', root); if (h) { h.style.setProperty('--a', `${(x + 0.5) * 360}deg`); h.style.setProperty('--sx', `${(x + 0.5) * 100}%`); } }, { passive: true });
        setInterval(() => { const b = $('.nbi-bot', root); if (!b) return; b.classList.remove('blink'); void b.offsetWidth; b.classList.add('blink'); }, 3800);

        /* scene 2 */
        const shelf = $('.nbi-shelf', root), picked = $('.nbi-picked', root);
        const showPick = () => { const c = COURSES.find(([k]) => k === state.course); if (!c) return; const txt = `${c[1]}${state.year ? ` · Year ${['I', 'II', 'III'][state.year - 1]}` : ''} — noted. Your shelf is being set up.`; picked.textContent = ''; picked.classList.add('is-on'); let i = 0; clearInterval(picked._t); picked._t = setInterval(() => { picked.textContent = txt.slice(0, ++i); if (i >= txt.length) clearInterval(picked._t); }, 28); };
        $$('.nbi-row', root).forEach((r) => r.addEventListener('click', () => { state.course = r.dataset.k; $$('.nbi-row', root).forEach((x) => x.classList.toggle('is-on', x === r)); shelf.classList.add('has-pick'); r.appendChild($('.nbi-lamp', root)); showPick(); }));
        $$('.nbi-pin', root).forEach((p) => p.addEventListener('click', () => { state.year = +p.dataset.y; $$('.nbi-pin', root).forEach((x) => x.classList.toggle('is-on', x === p)); showPick(); }));
        if (state.course) { const r = $(`.nbi-row[data-k="${state.course}"]`, root); if (r) r.click(); } if (state.year) $(`.nbi-pin[data-y="${state.year}"]`, root)?.classList.add('is-on');

        /* scene 3 */
        let typed = false; const typewriter = () => { const t = $('.nbi-chat .t', root); if (!t) return; const msg = 'Current through a conductor is proportional to the voltage across it.\nV = I × R — double the voltage, double the current (same resistor).'; if (typed || reduceMotion) { t.textContent = msg; $('.nbi-chat .cur', root)?.remove(); typed = true; return; } typed = true; let i = 0; const step = () => { t.textContent = msg.slice(0, i++); if (i <= msg.length) setTimeout(step, msg[i - 1] === '\n' ? 260 : 18 + Math.random() * 30); else $('.nbi-chat .cur', root)?.remove(); }; setTimeout(step, 900); };
        $$('.nbi-card', root).forEach((c) => c.addEventListener('click', () => { LS.set('nb-intro-q', c.dataset.q); finish(true, 'ai'); }));

        /* scene 5 */
        let cardBuilt = false; const buildCard = () => { if (cardBuilt) return; cardBuilt = true; const c = COURSES.find(([k]) => k === state.course); const id = $('.nbi-id', root); id.style.setProperty('--course', c ? c[2] : '#111110'); $('.c', id).textContent = c ? c[1] : 'Campus'; $('.y', id).textContent = state.year ? ['I', 'II', 'III'][state.year - 1] : '—'; $('.nm', id).textContent = state.name || 'Student'; $('.stripe img', id).src = geoAvatar(state.name || 'nexbook'); confetti(id.parentElement); };
        $('.nbi-id', root).addEventListener('click', (e) => { if (e.target.closest('.q')) { finish(true, e.target.closest('.q').dataset.go); return; } e.currentTarget.classList.toggle('is-flipped'); });
        const inp = $('.nbi-name input', root); inp.addEventListener('pointerdown', (e) => { e.stopPropagation(); setTimeout(() => inp.focus(), 0); }); inp.addEventListener('click', (e) => { e.stopPropagation(); inp.focus(); }); inp.addEventListener('input', () => { state.name = inp.value.trim(); $('.nbi-id .nm', root).textContent = state.name || 'Student'; $('.nbi-id .stripe img', root).src = geoAvatar(state.name || 'nexbook'); });
        $('.nbi-cta', root).addEventListener('click', () => finish(true));
        scenes[4].addEventListener('click', (e) => { if (e.target.closest('input, button, .nbi-id, .dog, a')) return; if (cur === 4 && !busy) finish(true); });

        function confetti(host) { if (reduceMotion) return; const box = el('span'); box.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:6'; const cols = ['#f5c542', '#2563eb', '#16a34a', '#ef4444', '#111110', '#a855f7']; for (let i = 0; i < 34; i++) { const p = el('i'); p.style.cssText = `position:absolute;left:50%;top:45%;width:6px;height:10px;border-radius:2px;background:${cols[i % 6]};opacity:0;animation:nbConf 1.8s cubic-bezier(.22,1,.36,1) ${(Math.random() * 0.3).toFixed(2)}s forwards;--dx:${((Math.random() - 0.5) * 420).toFixed(0)}px;--dy:${(-60 - Math.random() * 260).toFixed(0)}px`; box.appendChild(p); } host.appendChild(box); setTimeout(() => box.remove(), 2600); }

        function finish(done, go) {
            LS.set('nb-intro-done', '1'); LS.set('nb-intro-at', String(Date.now())); if (state.course) LS.set('nb-course', state.course); if (state.year) LS.set('nb-year', state.year); if (state.name) LS.set('nb-name', state.name);
            const bag = $('.nb-bag') || $('#authBtn'); if (done && bag && !reduceMotion) { const r = book.getBoundingClientRect(), b = bag.getBoundingClientRect(); book.style.setProperty('--dx', `${b.left + b.width / 2 - (r.left + r.width / 2)}px`); book.style.setProperty('--dy', `${b.top + b.height / 2 - (r.top + r.height / 2)}px`); book.classList.add('closing'); }
            root.classList.add('is-leaving'); setTimeout(() => { root.remove(); document.documentElement.style.overflow = ''; document.body.style.overflow = ''; document.body.style.overflowY = ''; document.body.classList.remove('modal-open'); personalise(); if (done) coach(); route(go); }, 850);
        }
        // open the cover
        scenes[0].classList.add('is-active'); const cover = $('.nbb-cover', root), coverL = $('.nbb-cover-left', root);
        setTimeout(() => { cover.classList.add('open'); coverL.classList.add('open'); }, reduceMotion ? 0 : 400);
        setTimeout(() => { cover.remove(); coverL.remove(); activate(0); busy = false; root.focus(); }, reduceMotion ? 100 : 2650);
    }

    /* ---------- Route after intro ---------- */
    function route(go) {
        if (!go) return; setTimeout(() => { if (go === 'buy') $('#browse-courses')?.scrollIntoView({ behavior: 'smooth' }); if (go === 'pyq') $('#pyqBtn')?.click(); if (go === 'ai') { if (window.openThinklyChat) { window.openThinklyChat(); const q = LS.get('nb-intro-q'); if (q) setTimeout(() => { const i = $('#expandedSearchInput'); if (i) { i.value = q + ': '; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } }, 600); } } }, 900);
    }

    /* ---------- Personalisation hooks (every visit) ---------- */
    function personalise() {
        const course = LS.get('nb-course'), name = LS.get('nb-name'), year = LS.get('nb-year');
        const kicker = $('#top p.hero-subtitle-shadow > span'); if (kicker && name && !kicker.dataset.nb) { kicker.dataset.nb = '1'; kicker.classList.add('nb-hi'); kicker.textContent = `Hi, ${name} 👋`; }
        const proof = $('#top .nb-proof span b'); if (proof && name) { proof.parentElement.innerHTML = `You + <b>44,000</b> students`; }
        if (course) { const mark = () => { const grid = $('#course-selection-container'); if (!grid) return; const tile = $$('.course-major-item', grid).find((t) => t.dataset.course === course && !/hon/i.test(t.dataset.major || '')); if (!tile || tile.dataset.nbMine) return; tile.dataset.nbMine = '1'; grid.prepend(tile); tile.firstElementChild?.appendChild(el('span', 'nb-your-shelf', 'Your shelf')); tile.style.display = ''; }; mark(); new MutationObserver(mark).observe(document.body, { childList: true, subtree: true }); }
        if (year) { document.documentElement.dataset.nbYear = year; }
        window.NB_USER_PREF = { course, name, year };
    }

    /* ---------- Spotlight tour (once) ---------- */
    function coach() {
        if (LS.get('nb-coach-done')) return; LS.set('nb-coach-done', '1');
        document.querySelectorAll('#nb-tour-teaser, .nba__popup, .nba__dim, #iosInstallGuide, #pwa-install-popup').forEach(e => e.remove());
        const closeAuth = document.getElementById('closeAuthModalBtn'); if (closeAuth) closeAuth.click();
        const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const PAD = 10, RAD = 14;

        const emoFaces = {
            excited: '<circle cx="22" cy="22" r="20" fill="#bae6fd" stroke="#0b1220" stroke-width="1.6"/><circle cx="16" cy="18" r="3" fill="#0b1220"/><circle cx="28" cy="18" r="3" fill="#0b1220"/><path d="M14 28c3 4 12 4 16 0" stroke="#0b1220" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="17" cy="17" r="1" fill="#fff"/><circle cx="29" cy="17" r="1" fill="#fff"/>',
            wave: '<circle cx="22" cy="22" r="20" fill="#bae6fd" stroke="#0b1220" stroke-width="1.6"/><circle cx="16" cy="18" r="2.5" fill="#0b1220"/><path d="M26 16c0 0 2-1 4 0" stroke="#0b1220" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M14 27c3 3 12 3 16 0" stroke="#0b1220" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M38 8c2-4 6-2 5 2s-4 6-6 4" stroke="#0b1220" stroke-width="1.4" fill="#fde68a" stroke-linecap="round"/>',
            wink: '<circle cx="22" cy="22" r="20" fill="#bae6fd" stroke="#0b1220" stroke-width="1.6"/><circle cx="16" cy="18" r="3" fill="#0b1220"/><path d="M25 18c2-1 5-1 7 0" stroke="#0b1220" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M14 27c3 4 12 4 16 0" stroke="#0b1220" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="17" cy="17" r="1" fill="#fff"/>',
            nod: '<circle cx="22" cy="22" r="20" fill="#bae6fd" stroke="#0b1220" stroke-width="1.6"/><circle cx="16" cy="19" r="2.5" fill="#0b1220"/><circle cx="28" cy="19" r="2.5" fill="#0b1220"/><path d="M18 28c2 2 8 2 10 0" stroke="#0b1220" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M22 2v-4" stroke="#0b1220" stroke-width="1.4" stroke-linecap="round"/>'
        };

        const ills = {
            bag: '<rect x="8" y="16" width="32" height="26" rx="4" fill="#fde68a" stroke="#111110" stroke-width="1.4"/><path d="M16 16v-5a8 8 0 0 1 16 0v5" stroke="#111110" stroke-width="1.6" fill="none"/><path d="M18 28h12" stroke="#111110" stroke-width="1.4" stroke-linecap="round"/><circle cx="24" cy="24" r="2" fill="#d4a017"/>',
            bot: '<circle cx="24" cy="24" r="18" fill="#e0f2fe" stroke="#111110" stroke-width="1.4"/><rect x="14" y="19" width="20" height="10" rx="5" fill="#0b1220"/><path d="M17 26c2-3 4-3 6 0" stroke="#7dd3fc" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M25 26c2-3 4-3 6 0" stroke="#7dd3fc" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M24 6v-3M20 5l-2-2M28 5l2-2" stroke="#111110" stroke-width="1.2" stroke-linecap="round"/><circle cx="24" cy="6" r="2" fill="#d4a017"/>',
            search: '<circle cx="20" cy="20" r="13" fill="#fff" stroke="#111110" stroke-width="1.6"/><path d="M30 30l12 12" stroke="#111110" stroke-width="2.4" stroke-linecap="round"/><path d="M14 18h12M14 23h7" stroke="#111110" stroke-width="1.4" stroke-linecap="round"/><circle cx="36" cy="12" r="4" fill="#fde68a" stroke="#111110" stroke-width="1"/><path d="M35 11l1 2 3-3" stroke="#111110" stroke-width="1" fill="none" stroke-linecap="round"/>'
        };

        const mob = innerWidth < 601;
        const STOPS = [
            { sel: mob ? '.mobile-nav-item:nth-child(2)' : '.nb-bag, #authBtn', title: 'Your backpack', desc: 'Books you save land here — check out when you\'re ready.', face: 'excited', ill: 'bag' },
            { sel: '#emoBot', title: 'That\'s me — Thinkly.', desc: 'Ask anything about your syllabus. Notes, quizzes, doubts.', face: 'wave', ill: 'bot' },
            { sel: mob ? '#dockSearchToggle' : '#freeResourceNotesBtn, #freeResourcePYQBtn', title: mob ? 'Search everything.' : 'Free resources, always.', desc: mob ? 'Notes, PYQs, past papers — tap here anytime to find it all.' : 'Notes, PYQs, assignments — everything your seniors left behind, for free.', face: 'wink', ill: 'search' }
        ];

        let step = 0;
        const overlay = el('div', 'nbs-overlay');
        const svgNS = 'http://www.w3.org/2000/svg';
        const svgEl = document.createElementNS(svgNS, 'svg');
        svgEl.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
        const defs = document.createElementNS(svgNS, 'defs');
        const mask = document.createElementNS(svgNS, 'mask');
        mask.id = 'nbs-mask';
        const maskFill = document.createElementNS(svgNS, 'rect');
        maskFill.setAttribute('width', '100%'); maskFill.setAttribute('height', '100%'); maskFill.setAttribute('fill', 'white');
        const maskHole = document.createElementNS(svgNS, 'rect');
        maskHole.setAttribute('fill', 'black'); maskHole.setAttribute('rx', String(RAD)); maskHole.classList.add('nbs-hole');
        mask.append(maskFill, maskHole);
        defs.appendChild(mask);
        const dimRect = document.createElementNS(svgNS, 'rect');
        dimRect.setAttribute('width', '100%'); dimRect.setAttribute('height', '100%');
        dimRect.classList.add('nbs-dim'); dimRect.setAttribute('mask', 'url(#nbs-mask)');
        svgEl.append(defs, dimRect);
        overlay.appendChild(svgEl);

        const glow = el('div', 'nbs-glow');
        const card = el('div', 'nbs-card');

        document.body.append(overlay, glow, card);

        function positionHole(target) {
            const r = target.getBoundingClientRect();
            const x = r.left - PAD, y = r.top - PAD, w = r.width + PAD * 2, h = r.height + PAD * 2;
            svgEl.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
            maskHole.setAttribute('x', String(x)); maskHole.setAttribute('y', String(y));
            maskHole.setAttribute('width', String(w)); maskHole.setAttribute('height', String(h));
            glow.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${RAD}px`;
            return { x, y, w, h };
        }

        function positionCard(hole) {
            const cw = Math.min(320, innerWidth - 32);
            card.style.width = cw + 'px';
            const isMob = innerWidth < 601;
            if (isMob) { card.style.left = '16px'; card.style.right = '16px'; card.style.top = 'auto'; card.style.bottom = '24px'; return; }
            const spaceBelow = innerHeight - (hole.y + hole.h);
            const spaceAbove = hole.y;
            const spaceRight = innerWidth - (hole.x + hole.w);
            const spaceLeft = hole.x;
            let top, left;
            if (spaceBelow > 220) { top = hole.y + hole.h + 16; left = Math.min(Math.max(16, hole.x + hole.w / 2 - cw / 2), innerWidth - cw - 16); }
            else if (spaceAbove > 220) { top = Math.max(16, hole.y - 220); left = Math.min(Math.max(16, hole.x + hole.w / 2 - cw / 2), innerWidth - cw - 16); }
            else if (spaceLeft > cw + 32) { top = Math.min(Math.max(16, hole.y), innerHeight - 240); left = hole.x - cw - 20; }
            else if (spaceRight > cw + 32) { top = Math.min(Math.max(16, hole.y), innerHeight - 240); left = hole.x + hole.w + 20; }
            else { top = Math.max(16, innerHeight / 2 - 110); left = Math.max(16, innerWidth / 2 - cw / 2); }
            card.style.left = left + 'px'; card.style.top = top + 'px'; card.style.bottom = 'auto'; card.style.right = 'auto';
        }

        function waitForScroll(target, cb) {
            target.scrollIntoView({ behavior: reduceM ? 'auto' : 'smooth', block: 'center' });
            if (reduceM) { cb(); return; }
            let t, fired = false;
            const done = () => { if (fired) return; fired = true; clearTimeout(t); window.removeEventListener('scroll', tick); cb(); };
            const tick = () => { clearTimeout(t); t = setTimeout(done, 120); };
            window.addEventListener('scroll', tick, { passive: true });
            t = setTimeout(done, 800);
        }

        function showStep(i) {
            step = i;
            card.classList.remove('is-in');
            card.classList.add('is-out');

            if (i >= STOPS.length) { showFinish(); return; }

            const s = STOPS[i];
            const target = $(s.sel);
            if (!target || target.getBoundingClientRect().width === 0) { showStep(i + 1); return; }

            waitForScroll(target, () => {
                const hole = positionHole(target);
                positionCard(hole);

                card.innerHTML = `
                    <span class="nbs-emo"><svg viewBox="0 0 44 44">${emoFaces[s.face]}</svg></span>
                    <span class="nbs-ill"><svg viewBox="0 0 48 48">${ills[s.ill]}</svg></span>
                    <h4>${s.title}</h4>
                    <p>${s.desc}</p>
                    <div class="nbs-foot">
                        <span class="nbs-dots">${STOPS.map((_, j) => `<i${j === i ? ' class="is-on"' : ''}></i>`).join('')}</span>
                        <button type="button" class="nbs-skip">Skip tour</button>
                        <button type="button" class="nbs-next">${i === STOPS.length - 1 ? 'Done' : 'Next'}<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
                    </div>`;

                requestAnimationFrame(() => requestAnimationFrame(() => { card.classList.remove('is-out'); card.classList.add('is-in'); }));

                $('.nbs-next', card).addEventListener('click', () => showStep(i + 1));
                $('.nbs-skip', card).addEventListener('click', cleanup);
            });
        }

        function showFinish() {
            glow.style.opacity = '0';
            maskHole.setAttribute('width', '0'); maskHole.setAttribute('height', '0');

            const cw = Math.min(320, innerWidth - 32);
            card.style.width = cw + 'px';
            card.style.left = (innerWidth / 2 - cw / 2) + 'px';
            card.style.top = (innerHeight / 2 - 100) + 'px';
            card.style.bottom = 'auto';

            card.innerHTML = `
                <div class="nbs-finish">
                    <span class="nbs-emo"><svg viewBox="0 0 44 44">${emoFaces.nod}</svg></span>
                    <h4>You're set. Go explore.</h4>
                    <p>Your campus is ready.</p>
                </div>`;

            requestAnimationFrame(() => requestAnimationFrame(() => { card.classList.remove('is-out'); card.classList.add('is-in'); }));
            setTimeout(cleanup, 2400);
        }

        function cleanup() {
            card.classList.add('is-out');
            glow.style.opacity = '0';
            overlay.style.opacity = '0'; overlay.style.transition = 'opacity 0.4s';
            setTimeout(() => { overlay.remove(); glow.remove(); card.remove(); window.scrollTo({ top: 0, behavior: 'smooth' }); }, 500);
        }

        overlay.addEventListener('click', (e) => { if (e.target === overlay || e.target === svgEl || e.target === dimRect) showStep(step + 1); });
        document.addEventListener('keydown', function handler(e) {
            if (e.key === 'Escape') { cleanup(); document.removeEventListener('keydown', handler); }
            if (e.key === 'ArrowRight' || e.key === 'Enter') showStep(step + 1);
        });

        setTimeout(() => showStep(0), reduceM ? 100 : 500);
    }

    /* ---------- Return-visit note (2nd visit, once) ---------- */
    function returnNote() {
        if (LS.get('nb-return-done')) return; const last = LS.get('nb-last-open', {}); const entries = Object.entries(last).sort((a, b) => b[1].at - a[1].at); if (!entries.length) return;
        const [id, info] = entries[0]; LS.set('nb-return-done', '1'); const name = LS.get('nb-name');
        const n = el('div', 'nb-return', `<b>Welcome back${name ? ', ' + name : ''}.</b>Last time you opened <strong>${info.what}</strong>. Pick up where you left off?<div class="r"><button type="button" class="c">Continue</button><button type="button" class="g">Later</button></div>`);
        document.body.appendChild(n); $('.c', n).addEventListener('click', () => { n.remove(); $('#' + id)?.click(); }); $('.g', n).addEventListener('click', () => n.remove()); setTimeout(() => n.remove(), 20000);
    }

    /* ---------- Tour teaser card (bottom) — tap to open the handbook ---------- */
    function teaser() {
        if (window.innerWidth < 768 || matchMedia('(max-width: 767px)').matches) return;
        if ($('#nb-tour-teaser') || $('#nb-intro')) return;
        const t = el('div'); t.id = 'nb-tour-teaser';
        t.innerHTML = `
        <style>
        @media (max-width: 767px) { #nb-tour-teaser { display: none !important; visibility: hidden !important; pointer-events: none !important; } }
        #nb-tour-teaser{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;opacity:0;transition:opacity .5s cubic-bezier(.22,1,.36,1);pointer-events:none;}
        #nb-tour-teaser.is-in{opacity:1;pointer-events:auto;}
        #nb-tour-teaser .tzr-dim{position:absolute;inset:0;background:rgba(17,17,16,0.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}
        #nb-tour-teaser .tzr{position:relative;display:flex;align-items:stretch;background:#fdf6e8;border:1.5px solid rgba(212,160,23,0.35);border-radius:24px;box-shadow:0 24px 60px -12px rgba(17,17,16,0.3);cursor:pointer;max-width:min(92vw,520px);width:100%;min-height:220px;overflow:hidden;transform:translateY(30px) scale(0.96);opacity:0;transition:transform .5s cubic-bezier(.22,1,.36,1),opacity .5s;}
        #nb-tour-teaser.is-in .tzr{transform:translateY(0) scale(1);opacity:1;}
        #nb-tour-teaser .tzr:hover{box-shadow:0 28px 70px -12px rgba(212,160,23,0.35);}
        #nb-tour-teaser .tzr:active{transform:scale(.98);}
        /* Red bookmark ribbon — only addition vs original */
        #nb-tour-teaser .bkmk{position:absolute;top:0;right:32px;z-index:3;filter:drop-shadow(0 2px 4px rgba(0,0,0,.16));}
        #nb-tour-teaser .bkmk path{fill:#d42b2b;}
        #nb-tour-teaser .art{flex:none;width:42%;position:relative;overflow:hidden;min-height:220px;}
        #nb-tour-teaser .art img{width:100%;height:100%;object-fit:cover;display:block;}
        #nb-tour-teaser .body{flex:1;padding:32px 24px 28px 22px;display:flex;flex-direction:column;justify-content:center;position:relative;}
        #nb-tour-teaser .body b{display:block;font:700 1.4rem/1.3 'Playfair Display',Georgia,serif;color:#111110;margin-bottom:4px;}
        #nb-tour-teaser .body .line{width:56px;height:2.5px;background:#d4a017;border-radius:2px;margin:8px 0 14px;}
        #nb-tour-teaser .body .line::after{content:'✦';position:absolute;margin-left:62px;margin-top:-8px;font-size:11px;color:#d4a017;}
        #nb-tour-teaser .body small{display:flex;align-items:center;gap:8px;font:500 .88rem/1.5 Inter,system-ui;color:rgba(17,17,16,.55);}
        #nb-tour-teaser .body small i{width:8px;height:8px;border-radius:50%;background:#d4a017;flex:none;}
        #nb-tour-teaser .go{position:absolute;bottom:22px;right:20px;width:48px;height:48px;border-radius:50%;background:#111110;display:grid;place-items:center;transition:transform .3s;box-shadow:0 4px 12px rgba(17,17,16,0.2);}
        #nb-tour-teaser .tzr:hover .go{transform:scale(1.06);}
        #nb-tour-teaser .go svg{width:20px;height:20px;stroke:#d4a017;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
        #nb-tour-teaser .x{position:absolute;top:14px;right:14px;width:34px;height:34px;border-radius:50%;background:#111110;color:#fff;border:none;display:grid;place-items:center;cursor:pointer;padding:0;transition:transform .25s,background .2s;z-index:4;box-shadow:0 2px 8px rgba(17,17,16,0.15);}
        #nb-tour-teaser .x:hover{transform:scale(1.1) rotate(90deg);background:#2a2a28;}
        #nb-tour-teaser .x svg{width:14px;height:14px;stroke:#fff;stroke-width:2.4;stroke-linecap:round;fill:none;}
        #nb-tour-teaser.is-out .tzr{transform:translateY(40px) scale(0.94);opacity:0;}
        #nb-tour-teaser.is-out .tzr-dim{opacity:0;}
        @media(max-width:480px){#nb-tour-teaser .tzr{max-width:calc(100vw - 28px);border-radius:20px;min-height:190px;}#nb-tour-teaser .art{width:40%;min-height:190px;}#nb-tour-teaser .body{padding:26px 18px 22px 16px;}#nb-tour-teaser .body b{font-size:1.2rem;}#nb-tour-teaser .go{width:44px;height:44px;bottom:18px;right:16px;}}
        </style>
        <div class="tzr-dim"></div>
        <div class="tzr" role="button" tabindex="0" aria-label="Open the NEXBOOK campus tour">
            <svg class="bkmk" viewBox="0 0 28 42" width="28" height="42"><path d="M0 0h28v42l-14-9L0 42z"/></svg>
            <span class="art"><img src="images/pop.avif" alt="Campus tour illustration" /></span>
            <div class="body">
                <b>New here?<br>Take the campus tour</b>
                <span class="line"></span>
                <small><i></i>5 quick pages<br>under a minute</small>
                <span class="go"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
            </div>
            <button class="x" type="button" aria-label="Dismiss tour"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>`;
        document.body.appendChild(t);
        // Reveal the teaser only after its illustration is ready, so the card
        // and image enter together instead of showing an empty image slot.
        const teaserImage = $('.art img', t);
        const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('is-in')));
        if (teaserImage && !teaserImage.complete) {
            teaserImage.addEventListener('load', reveal, { once: true });
            teaserImage.addEventListener('error', reveal, { once: true });
        } else {
            reveal();
        }
        const dismiss = (open) => { t.classList.add('is-out'); setTimeout(() => { t.remove(); document.documentElement.style.overflow = ''; document.body.style.overflow = ''; document.body.style.overflowY = ''; document.body.classList.remove('modal-open'); }, 550); if (open) { setTimeout(build, 300); } else { LS.set('nb-intro-done', '1'); } };
        $('.tzr', t).addEventListener('click', () => dismiss(true));
        $('.x', t).addEventListener('click', (e) => { e.stopPropagation(); dismiss(false); });
        $('.tzr-dim', t).addEventListener('click', (e) => { e.stopPropagation(); dismiss(false); });
    }

    onReady(() => {
        const params = new URLSearchParams(location.search);
        const force = params.get('intro') === '1'; const skip = params.get('intro') === '0';
        if (force) { LS.set('nb-intro-done', ''); }
        personalise();
        if (!LS.get('nb-intro-done') && !skip && window.innerWidth >= 768 && !matchMedia('(max-width: 767px)').matches) { setTimeout(teaser, 1200); }
        else { setTimeout(returnNote, 1800); }
        window.NB_INTRO = { open: () => { $('#nb-intro')?.remove(); $('#nb-tour-teaser')?.remove(); build(); }, tour: coach };
    });
})();
