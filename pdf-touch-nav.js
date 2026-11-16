// === Block 51 ===
// ========================================
// PDF NO-RELOAD SYSTEM
// ========================================
(function () {
    let lastScrollY = 0;

    // ✅ STEP 1: Global PDF click interceptor
    document.addEventListener("click", function (e) {
        const link = e.target.closest(".pdf-link");
        if (!link) return;

        e.preventDefault(); // 🔥 यहीं reload रुकता है
        e.stopPropagation();

        const pdfUrl = link.getAttribute("href") || link.dataset.pdf || link.dataset.pdfUrl;

        if (pdfUrl) {
            openPDF(pdfUrl);
        }
    });

    // ✅ STEP 2: PDF को overlay में खोलो
    function openPDF(url) {
        if (!url) return;

        const isStandalone = window.matchMedia('(display-mode: standalone)').matches
            || window.navigator.standalone === true;

        // 🚀 Google Drive: uc?export=download&id=ID  →  convert for display
        let fileId = null;
        if (url.includes('drive.google.com')) {
            // New format: /uc?export=download&id=FILE_ID
            const ucMatch = url.match(/[?&]id=([^&"]+)/);
            if (ucMatch) fileId = ucMatch[1];

            // Old fallback: /file/d/FILE_ID/...
            if (!fileId) {
                const fdMatch = url.match(/\/file\/d\/([^/"]+)/);
                if (fdMatch) fileId = fdMatch[1];
            }

            if (fileId) {
                if (isStandalone) {
                    // In PWA standalone mode: open in external browser (Chrome Custom Tab / SFSafariVC)
                    // This bypasses iframe restrictions completely
                    window.open(
                        'https://drive.google.com/file/d/' + fileId + '/view',
                        '_blank',
                        'noopener,noreferrer'
                    );
                    return;
                }
                // In normal browser: use /preview for iframe embedding
                url = 'https://drive.google.com/file/d/' + fileId + '/preview';
            }
        }

        // 🚀 Non-Drive PDFs in standalone mode: use Google Docs Viewer
        if (isStandalone && !fileId) {
            url = 'https://docs.google.com/viewer?embedded=true&url=' + encodeURIComponent(url);
        }

        const overlay = document.getElementById("pdfOverlay");
        const frame = document.getElementById("pdfFrame");
        const spinner = document.getElementById("pdfLoadingSpinner");

        if (overlay && frame) {
            // Apple-style scroll freeze
            const scrollY = window.scrollY;
            document.body.style.setProperty('--scroll-y', `${scrollY}px`);
            document.body.classList.add('modal-open');

            // Show spinner immediately, hide on load
            if (spinner) { spinner.classList.remove('hidden'); }
            frame.onload = () => { if (spinner) spinner.classList.add('hidden'); };
            frame.src = url;
            overlay.style.display = "block";

            // Push history state so back button closes the overlay without hash in URL
            history.pushState({ type: 'pdf', scrollY }, '', window.location.pathname + window.location.search);
        }
    }

    // ✅ STEP 3: PDF overlay show करो
    function showPDFOverlay(url) {
        // Apple-style freeze
        const scrollY = window.scrollY;
        document.body.style.setProperty('--scroll-y', `${scrollY}px`);
        document.body.classList.add('modal-open');

        document.getElementById("pdfFrame").src = url;
        document.getElementById("pdfOverlay").style.display = "block";
    }

    // ✅ STEP 4: Close button handler
    document.getElementById("pdfCloseBtn").addEventListener("click", function () {
        closePDF();
    });

    // ✅ STEP 5: Back button = modal close + scroll restore (NO RELOAD)
    window.addEventListener("popstate", (e) => {
        const overlay = document.getElementById("pdfOverlay");
        if (overlay && overlay.style.display === "block") {
            closePDF(true);
            return;
        }

        // 🔥 Restore exact scroll position from history state
        if (e.state && e.state.scrollY !== undefined) {
            requestAnimationFrame(() => {
                window.scrollTo(0, e.state.scrollY);
            });
        } else {
            // Fallback to sessionStorage
            const savedY = sessionStorage.getItem("scrollY");
            if (savedY !== null) {
                requestAnimationFrame(() => {
                    window.scrollTo(0, parseInt(savedY));
                });
            }
        }
    });

    function closePDF(fromPopstate = false) {
        document.getElementById("pdfOverlay").style.display = "none";
        document.getElementById("pdfFrame").src = "";
        // Reset spinner for next open
        const spinner = document.getElementById("pdfLoadingSpinner");
        if (spinner) spinner.classList.remove('hidden');

        // Apple-style restore
        const scrollY = document.body.style.getPropertyValue('--scroll-y');
        document.body.classList.remove('modal-open');
        document.body.style.removeProperty('--scroll-y');

        if (!fromPopstate) {
            history.back();
        }

        // Restore scroll position
        requestAnimationFrame(() => {
            window.scrollTo(0, parseInt(scrollY || lastScrollY || '0'));
        });
    }

    // Make functions global for any inline onclick usage
    window.openPDF = openPDF;
    window.closePDF = closePDF;

    console.log('✅ PDF no-reload system active');
})();

// === Block 52 ===
(function () {
    var api = window._nexCleanChatAPI;
    if (!api) return;


    window.startNewChat = api.startNewChat;
    window.deleteAllChats = api.deleteAllChats;
    window.renderThinklyHistory = api.renderThinklyHistory;
    window.loadChatFromHistory = api.loadChatFromHistory;
    window.deleteSingleChat = api.deleteSingleChat;


    try {
        Object.defineProperty(window, 'activeChatMessages', {
            get: function () { return api.getChatHistory(); },
            configurable: true
        });
    } catch (e) { }

    console.log('✅ Clean Thinkly chat API restored');
})();

// === Block 53 ===
(function () {
    const TOUCH_DEDUP_MS = 450;
    let lastManagedTouchAt = 0;

    const studyActionMap = {
        syllabusBtn: () => window.ModalManager?.open('syllabusModal'),
        pyqBtn: () => window.openUnifiedModal?.('pyq'),
        practicalsBtn: () => window.openUnifiedModal?.('practicals'),
        assignmentsBtn: () => window.openUnifiedModal?.('assignments'),
        notesBtn: () => window.openUnifiedModal?.('notes'),
        timeTableBtn: () => window.ModalManager?.open('timeTableModal')
    };

    function markManagedTouch() {
        lastManagedTouchAt = Date.now();
    }

    function hadRecentManagedTouch() {
        return Date.now() - lastManagedTouchAt < TOUCH_DEDUP_MS;
    }

    function isManagedTapTarget(target) {
        return Boolean(
            target.closest('#expandedSendButton') ||
            target.closest('#sendBtn') ||
            target.closest('#expandedQuickPills .ai-pill') ||
            target.closest('#study-material-grid button[id]') ||
            target.closest('[onclick*="showProfileModalNEXBOOK"]')
        );
    }

    // Open upload form in a new tab without disturbing the current view/scroll
    function openUploadForm() {
        const url = 'https://docs.google.com/forms/d/e/1FAIpQLSdXcnrqFqBhZs1GUL5mHDzFcl4Ioy0j837pv5kadUiZrl55Gw/viewform?usp=dialog';
        const win = window.open(url, '_blank', 'noopener,noreferrer');
        if (win) win.opener = null;
    }
    window.openUploadForm = openUploadForm;

    function syncThinklyVisibility() {
        const hero = document.getElementById('thinkly-ai-hero');
        const expandedView = document.getElementById('expandedView');
        if (!hero || !expandedView) return;

        const isExpanded = hero.classList.contains('active-mode') || expandedView.classList.contains('visible');
        if (!isExpanded) return;

        hero.style.opacity = '1';
        hero.style.visibility = 'visible';
        hero.style.pointerEvents = 'auto';


        if (expandedView.style.display === 'none') {
            expandedView.style.display = 'flex';
        }
    }

    function sendFrom(inputId, buttonId) {
        const input = document.getElementById(inputId);
        const button = document.getElementById(buttonId);
        if (!input || !button || typeof window.handleSend !== 'function') return;

        // Use the actual input value instead of relying on the fragile CSS "disabled" class
        const text = (input.value || '').trim();
        const attachmentState = window.__thinklyAttachmentState || null;
        if (!text && !(attachmentState && !attachmentState.processing && (attachmentState.context || attachmentState.dataUrl))) return;

        // Keep UI state in sync: if text exists but class is stale, clean it up
        if (button.classList.contains('disabled')) {
            button.classList.remove('disabled');
        }

        if (buttonId === 'expandedSendButton') {
            const expandedPills = document.getElementById('expandedQuickPills');
            if (expandedPills) expandedPills.style.display = 'none';
        }

        window.handleSend(input, button);
    }

    function sendQuickPill(pill) {
        const expandedInput = document.getElementById('expandedSearchInput');
        const expandedButton = document.getElementById('expandedSendButton');
        if (!pill || !expandedInput || !expandedButton || typeof window.handleSend !== 'function') return;

        const pillText = pill.getAttribute('data-pill') || pill.textContent.trim();
        const pillKey = pill.dataset.key || (typeof getPillKey === 'function' ? getPillKey(pillText) : null);

        if (pillKey) {
            expandedInput.dataset.key = pillKey;
        }
        // expandedInput.value = pillText; // Removed per user request

        const expandedPills = document.getElementById('expandedQuickPills');
        if (expandedPills) expandedPills.style.display = 'none';

        window.handleSend(expandedInput, expandedButton, true, pillText);
    }

    function handleManagedTap(event, isTouchEvent) {
        const expandedSendButton = event.target.closest('#expandedSendButton');
        if (expandedSendButton) {
            if (isTouchEvent) markManagedTouch();
            event.preventDefault();
            event.stopImmediatePropagation();
            syncThinklyVisibility();
            const expandedInput = document.getElementById('expandedSearchInput');

            // Directly invoke the same handler Enter uses to avoid any intermediate gating
            if (expandedInput && typeof window.handleSend === 'function') {
                window.handleSend(expandedInput, expandedSendButton);
            } else if (typeof window.handleMainSend === 'function') {
                window.handleMainSend(true);
            } else {
                sendFrom('expandedSearchInput', 'expandedSendButton');
            }
            return true;
        }

        const compactSendButton = event.target.closest('#sendBtn');
        if (compactSendButton) {
            if (isTouchEvent) markManagedTouch();
            event.preventDefault();
            event.stopImmediatePropagation();
            sendFrom('searchInput', 'sendBtn');
            return true;
        }

        const quickPill = event.target.closest('#expandedQuickPills .ai-pill');
        if (quickPill) {
            if (isTouchEvent) markManagedTouch();
            event.preventDefault();
            event.stopImmediatePropagation();
            syncThinklyVisibility();
            sendQuickPill(quickPill);
            return true;
        }

        const studyButton = event.target.closest('#study-material-grid button[id]');
        if (studyButton && studyActionMap[studyButton.id]) {
            if (isTouchEvent) markManagedTouch();
            event.preventDefault();
            event.stopImmediatePropagation();
            studyActionMap[studyButton.id]();
            return true;
        }

        const leaderboardCard = event.target.closest('[onclick*="showProfileModalNEXBOOK"]');
        if (leaderboardCard && isTouchEvent) {
            markManagedTouch();
            event.preventDefault();
            event.stopImmediatePropagation();
            leaderboardCard.click();
            return true;
        }

        return false;
    }

    let touchStartX = 0;
    let touchStartY = 0;
    let isScrolling = false;

    document.addEventListener('touchstart', (event) => {
        isScrolling = false;
        if (event.touches && event.touches.length > 0) {
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
        }
    }, { passive: true, capture: true });

    document.addEventListener('touchmove', (event) => {
        if (!isScrolling && event.touches && event.touches.length > 0) {
            const diffX = Math.abs(event.touches[0].clientX - touchStartX);
            const diffY = Math.abs(event.touches[0].clientY - touchStartY);
            if (diffX > 10 || diffY > 10) {
                isScrolling = true;
            }
        }
    }, { passive: true, capture: true });

    document.addEventListener('touchend', (event) => {
        if (isScrolling) return; // Prevent tap if user was scrolling
        handleManagedTap(event, true);
    }, true);

    document.addEventListener('click', (event) => {
        if (isScrolling) return; // Ignore click after scroll
        const handled = handleManagedTap(event, false);
        if (handled) return;
    }, true);

    const bindThinklyObservers = () => {
        const hero = document.getElementById('thinkly-ai-hero');
        const expandedView = document.getElementById('expandedView');
        if (!hero || !expandedView || !('MutationObserver' in window)) return;

        const observer = new MutationObserver(syncThinklyVisibility);
        observer.observe(hero, { attributes: true, attributeFilter: ['class', 'style'] });
        observer.observe(expandedView, { attributes: true, attributeFilter: ['class', 'style'] });
        syncThinklyVisibility();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindThinklyObservers, { once: true });
    } else {
        bindThinklyObservers();
    }
})();

// === Block 54 ===
document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.getElementById('navbarI');
    const ribbon = document.querySelector('.nb-bookmark');
    if (!navbar) return;
    let prevY = window.scrollY;
    let ticking = false;
    const GLASS_THRESHOLD = 20;   // px before glassmorphism kicks in
    const HIDE_THRESHOLD = 200;   // px before hide-on-scroll-down activates

    function updateNavbar() {
        const y = window.scrollY;

        // Glassmorphism
        if (y > GLASS_THRESHOLD) {
            navbar.classList.add('nb-scrolled');
        } else {
            navbar.classList.remove('nb-scrolled');
        }

        // Hide on scroll down / show on scroll up (no shrinking — full size preserved)
        if (y > HIDE_THRESHOLD && y > prevY + 5) {
            navbar.classList.add('nb-hidden');
        } else if (y < prevY - 5 || y <= GLASS_THRESHOLD) {
            navbar.classList.remove('nb-hidden');
        }

        // Red ribbon: visible only at top of page
        if (ribbon) {
            if (y > GLASS_THRESHOLD) {
                ribbon.classList.add('nb-ribbon-hidden');
            } else {
                ribbon.classList.remove('nb-ribbon-hidden');
            }
        }

        prevY = y;
        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(updateNavbar); }
    }, { passive: true });

    updateNavbar();
});

// === Block 55 ===
document.addEventListener('DOMContentLoaded', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.section-eyebrow').forEach(el => el.parentElement && el.parentElement.classList.add('reveal'));
    document.querySelectorAll('.premium-highlight-box').forEach(el => el.classList.add('reveal'));

    const gridSelector = '#course-selection-container, #study-material-grid, #college-essentials .grid, #academy-x-content .grid';

    // Reduced motion, a background tab on load, or no IO support → show everything, no choreography
    if (reduceMotion || document.hidden || !('IntersectionObserver' in window)) {
        document.documentElement.classList.add('nb-no-motion');
        document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-in'));
        return;
    }
    const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));

    // Card grids are partly rendered by JS later, so re-scan a few times
    const setupGridReveal = () => {
        document.querySelectorAll(gridSelector).forEach(grid => {
            if (grid.dataset.revealBound) return;
            grid.dataset.revealBound = '1';
            grid.classList.add('reveal-grid');
            io.observe(grid);
        });
    };
    setupGridReveal();
    window.addEventListener('load', setupGridReveal);
    [800, 2000, 4000].forEach(t => setTimeout(setupGridReveal, t));
});

// --- Study Library: search filters the tiles, chips open the existing tools ---
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('studyLibrarySearch');
    const wrapper = document.getElementById('study-material-wrapper');
    const grid = document.getElementById('study-material-grid');
    if (!input || !wrapper || !grid) return;

    let emptyEl = grid.querySelector('.study-empty');
    if (!emptyEl) {
        emptyEl = document.createElement('div');
        emptyEl.className = 'study-empty nb-empty';
        emptyEl.innerHTML = '<h3>Nothing matches that yet</h3><p>Try “syllabus”, “PYQ”, “notes”, “assignment”, “practical” or “time table”.</p>';
        grid.appendChild(emptyEl);
    }

    const tiles = () => [...grid.children].filter(el => !el.classList.contains('study-empty'));
    const apply = () => {
        const q = input.value.trim().toLowerCase();
        if (!q) {
            wrapper.classList.remove('is-searching', 'is-empty');
            tiles().forEach(el => el.classList.remove('study-hide'));
            return;
        }
        wrapper.classList.add('is-searching');
        let shown = 0;
        tiles().forEach(el => {
            const hit = el.textContent.toLowerCase().includes(q);
            el.classList.toggle('study-hide', !hit);
            if (hit) shown++;
        });
        wrapper.classList.toggle('is-empty', shown === 0);
    };
    input.addEventListener('input', apply);
    input.addEventListener('search', apply);

    // "/" focuses the library search when not typing elsewhere
    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && !e.metaKey && !e.ctrlKey && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
            e.preventDefault(); input.focus();
        }
    });

    document.querySelectorAll('.study-chip[data-open]').forEach(chip => {
        chip.addEventListener('click', () => {
            const target = document.getElementById(chip.dataset.open);
            if (target) target.click();
        });
    });
});

// === Block 56 ===
document.addEventListener('DOMContentLoaded', () => {
    const joinBtn = document.getElementById('joinGroupsBtn');
    const joinDropdown = document.getElementById('joinGroupsDropdown');
    const joinChevron = document.getElementById('joinGroupsChevron');
    if (!joinBtn || !joinDropdown) return;

    let dropdownOpen = false;

    joinBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownOpen = !dropdownOpen;
        if (dropdownOpen) {
            joinDropdown.classList.remove('hidden', 'opacity-0', 'pointer-events-none', '-translate-y-2');
            joinDropdown.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
            if (joinChevron) joinChevron.style.transform = 'rotate(180deg)';
        } else {
            joinDropdown.classList.add('hidden', 'opacity-0', 'pointer-events-none', '-translate-y-2');
            joinDropdown.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
            if (joinChevron) joinChevron.style.transform = '';
        }
    });

    document.addEventListener('click', () => {
        if (dropdownOpen) {
            dropdownOpen = false;
            joinDropdown.classList.add('hidden', 'opacity-0', 'pointer-events-none', '-translate-y-2');
            joinDropdown.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
            if (joinChevron) joinChevron.style.transform = '';
        }
    });
});
