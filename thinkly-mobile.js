// === Block 57 ===
(function initThinklyMobileController() {
    const hero = document.getElementById('thinkly-ai-hero');
    const expandedView = document.getElementById('expandedView');
    const expandedChat = document.getElementById('expandedChatOutput');
    const inputArea = document.querySelector('#thinkly-ai-hero .expanded-input-area');

    if (!hero || !expandedView || !expandedChat || !inputArea) return;

    const root = document.documentElement;
    const baseCloseThinklyChat = typeof window.closeThinklyChat === 'function' ? window.closeThinklyChat.bind(window) : null;
    const baseCloseThinklyAi = typeof window.closeThinklyAI === 'function' ? window.closeThinklyAI.bind(window) : null;
    let keyboardRaf = 0;
    let keyboardScrollLocked = false;
    let lockedPageScrollX = window.scrollX;
    let lockedPageScrollY = window.scrollY;
    let stableLayoutHeight = Math.max(
        window.innerHeight || 0,
        document.documentElement.clientHeight || 0,
        window.visualViewport ? Math.round(window.visualViewport.height + window.visualViewport.offsetTop) : 0
    );

    function isThinklyInput(target) {
        return Boolean(target && (target.id === 'searchInput' || target.id === 'expandedSearchInput'));
    }

    function isExpandedOpen() {
        return expandedView.classList.contains('visible') || hero.classList.contains('active-mode');
    }

    function setKeyboardScrollLock(locked) {
        if (keyboardScrollLocked === locked) return;
        keyboardScrollLocked = locked;

        if (locked) {
            lockedPageScrollX = window.scrollX;
            lockedPageScrollY = window.scrollY;
            document.addEventListener('touchmove', preventBackgroundScroll, { passive: false, capture: true });
            document.addEventListener('wheel', preventBackgroundScroll, { passive: false, capture: true });
        } else {
            document.removeEventListener('touchmove', preventBackgroundScroll, { capture: true });
            document.removeEventListener('wheel', preventBackgroundScroll, { capture: true });
        }

        root.classList.toggle('thinkly-keyboard-open', locked);
        document.body.classList.toggle('thinkly-keyboard-open', locked);
    }

    function restoreLockedPageScroll() {
        if (!keyboardScrollLocked) return;
        if (window.scrollX !== lockedPageScrollX || window.scrollY !== lockedPageScrollY) {
            window.scrollTo(lockedPageScrollX, lockedPageScrollY);
        }
    }

    function isChatScrollSurface(target) {
        return Boolean(target && target.closest('#expandedChatOutput'));
    }

    function preventBackgroundScroll(event) {
        if (!keyboardScrollLocked) return;
        if (isChatScrollSurface(event.target)) return;
        event.preventDefault();
    }

    function forceThinklyCollapsedState() {
        hero.classList.remove('active-mode', 'skip-home');
        hero.style.opacity = '0';
        hero.style.visibility = 'hidden';
        hero.style.pointerEvents = 'none';
        hero.style.display = 'none';
        expandedView.classList.remove('visible');
        expandedView.style.display = 'none';
        expandedView.style.opacity = '0';
        expandedView.style.pointerEvents = 'none';
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        setKeyboardScrollLock(false);
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
    }

    function closeExpandedThinkly(fromHistory = false) {
        if (fromHistory) {
            window.thinklyHistoryPushed = false;
            if (baseCloseThinklyChat) {
                baseCloseThinklyChat(true);
            } else if (baseCloseThinklyAi) {
                baseCloseThinklyAi(true);
            }
            forceThinklyCollapsedState();
            syncKeyboardViewport();
            return;
        }

        if (isExpandedOpen() && window.thinklyHistoryPushed) {
            history.back();
            return;
        }

        if (baseCloseThinklyChat) {
            baseCloseThinklyChat(false);
        } else if (baseCloseThinklyAi) {
            baseCloseThinklyAi(false);
        }
        forceThinklyCollapsedState();
        syncKeyboardViewport();
    }

    window.closeThinklyChat = closeExpandedThinkly;
    window.closeThinklyAI = closeExpandedThinkly;

    window.__thinklyCloseKeyboardAfterSend = function (inputElement) {
        if (!isThinklyInput(inputElement)) return;

        root.classList.add('thinkly-keyboard-transitioning');
        inputElement.blur();
        if (document.activeElement && isThinklyInput(document.activeElement)) {
            document.activeElement.blur();
        }
        syncKeyboardViewport();
        setTimeout(syncKeyboardViewport, 80);
        setTimeout(() => {
            root.classList.remove('thinkly-keyboard-transitioning');
            syncKeyboardViewport();
        }, 320);
    };

    function applyKeyboardViewport() {
        const visible = isExpandedOpen();
        const vv = window.visualViewport;
        const layoutCandidate = Math.max(
            window.innerHeight || 0,
            document.documentElement.clientHeight || 0,
            vv ? Math.round(vv.height + vv.offsetTop) : 0
        );
        if (!visible || layoutCandidate >= stableLayoutHeight - 24) {
            stableLayoutHeight = Math.max(stableLayoutHeight, layoutCandidate);
        }

        const viewportHeight = vv
            ? Math.max(320, Math.round(vv.height + Math.max(0, vv.offsetTop || 0)))
            : Math.max(320, layoutCandidate);
        const keyboardHeight = vv
            ? Math.max(0, Math.round(stableLayoutHeight - vv.height - Math.max(0, vv.offsetTop || 0)))
            : 0;
        const keyboardOpen = visible && keyboardHeight > 90;
        const keyboardOffset = keyboardOpen ? keyboardHeight : 0;
        const inputReserve = Math.ceil((inputArea.getBoundingClientRect().height || 104) + 20);

        root.style.setProperty('--thinkly-input-reserve', `${inputReserve}px`);

        if (visible) {
            root.style.setProperty('--thinkly-visible-height', `${viewportHeight}px`);
            root.style.setProperty('--thinkly-keyboard-offset', '0px');
            expandedView.style.top = '0px';
            expandedView.style.height = `${viewportHeight}px`;
            inputArea.style.bottom = '0px';
            document.documentElement.style.overflow = 'hidden';
            document.body.style.overflow = 'hidden';
            setKeyboardScrollLock(keyboardOpen);
            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.width = '';
            requestAnimationFrame(() => {
                if (keyboardOpen || window.shouldAutoScrollChat !== false) {
                    expandedChat.scrollTop = expandedChat.scrollHeight;
                }
            });
        } else {
            root.style.removeProperty('--thinkly-keyboard-offset');
            root.style.setProperty('--thinkly-visible-height', '100dvh');
            expandedView.style.top = '0px';
            expandedView.style.height = '100dvh';
            inputArea.style.bottom = '0px';
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
            setKeyboardScrollLock(false);
            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.width = '';
        }
    }

    function syncKeyboardViewport() {
        cancelAnimationFrame(keyboardRaf);
        keyboardRaf = requestAnimationFrame(applyKeyboardViewport);
    }

    window.addEventListener('popstate', (event) => {
        if (window.__thinklyAnalyzerSheetOpen || window.__thinklyAnalyzerSheet?.isOpen?.()) {
            event.preventDefault();
            event.stopImmediatePropagation();
            window.__thinklyAnalyzerSheet.close({ fromHistory: true });
            return;
        }
        if (!isExpandedOpen()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        closeExpandedThinkly(true);
    }, true);

    document.addEventListener('click', (event) => {
        const closeButton = event.target.closest('#closeButton');
        if (!closeButton) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        closeExpandedThinkly(false);
    }, true);

    window.visualViewport?.addEventListener('resize', syncKeyboardViewport, { passive: true });
    window.visualViewport?.addEventListener('scroll', syncKeyboardViewport, { passive: true });
    window.addEventListener('resize', syncKeyboardViewport, { passive: true });
    window.addEventListener('focusin', (event) => {
        if (isThinklyInput(event.target)) {
            setTimeout(syncKeyboardViewport, 25);
        }
    }, true);
    window.addEventListener('focusout', (event) => {
        if (isThinklyInput(event.target)) {
            setTimeout(syncKeyboardViewport, 90);
        }
    }, true);
    document.addEventListener('input', (event) => {
        if (isThinklyInput(event.target)) {
            syncKeyboardViewport();
        }
    }, true);
    window.addEventListener('scroll', restoreLockedPageScroll, true);

    if ('MutationObserver' in window) {
        const observer = new MutationObserver(syncKeyboardViewport);
        observer.observe(hero, { attributes: true, attributeFilter: ['class', 'style'] });
        observer.observe(expandedView, { attributes: true, attributeFilter: ['class', 'style'] });
    }

    syncKeyboardViewport();
})();

// === Block 58 ===
(function initThinklyProductionUx() {
    const CHAT_INPUT_SELECTOR = [
        '#thinkly-ai-hero .thinkly-chat-input',
        '#thinkly-ai-hero input[type="text"]',
        '#thinkly-ai-hero textarea',
        '.chat-wrapper .chat-input'
    ].join(',');

    function ensureGlobalAutofillDecoys() {
        if (document.getElementById('thinklyGlobalAutofillDecoys')) return;

        const decoys = document.createElement('div');
        decoys.id = 'thinklyGlobalAutofillDecoys';
        decoys.className = 'thinkly-autofill-decoy';
        decoys.setAttribute('aria-hidden', 'true');
        decoys.innerHTML = `
            <input type="text" tabindex="-1" autocomplete="new-password" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="text" data-lpignore="true" data-form-type="other" data-1p-ignore="true" data-bwignore="true" name="thinkly_input_unique_decoy" value="">
            <input type="password" tabindex="-1" autocomplete="new-password" data-lpignore="true" data-form-type="other" data-1p-ignore="true" data-bwignore="true" name="thinkly_password_decoy_global" value="">
        `;
        document.body.appendChild(decoys);
    }

    function hardenThinklyChatInput(input) {
        if (!input || input.dataset.thinklyAutofillHardened === 'true') return;

        input.dataset.thinklyAutofillHardened = 'true';
        const fieldName = input.id === 'expandedSearchInput' ? 'chat_input_expanded_field' : 'chat_input_inline_field';
        input.setAttribute('autocomplete', 'off');
        input.setAttribute('autocorrect', 'off');
        input.setAttribute('autocapitalize', 'off');
        input.setAttribute('spellcheck', 'false');
        input.setAttribute('inputmode', 'text');
        input.setAttribute('data-lpignore', 'true');
        input.setAttribute('data-form-type', 'other');
        input.setAttribute('data-1p-ignore', 'true');
        input.setAttribute('data-bwignore', 'true');
        input.setAttribute('data-gramm', 'false');
        input.setAttribute('data-ms-editor', 'false');
        input.setAttribute('aria-autocomplete', 'none');
        input.setAttribute('name', fieldName);
        input.setAttribute('data-thinkly-autofill-id', 'e7j2m1');

        const parentForm = input.closest('form');
        if (parentForm) {
            parentForm.setAttribute('autocomplete', 'off');
            parentForm.setAttribute('data-form-type', 'other');
            parentForm.setAttribute('data-lpignore', 'true');
        }

        const suppressCredentials = () => {
            try {
                navigator.credentials?.preventSilentAccess?.();
            } catch (error) {
                console.warn('Thinkly credential suppression failed:', error);
            }
        };

        input.addEventListener('focus', suppressCredentials, { passive: true });
        input.addEventListener('pointerdown', suppressCredentials, { passive: true });
    }

    function hardenAllThinklyInputs() {
        ensureGlobalAutofillDecoys();
        document.querySelectorAll(CHAT_INPUT_SELECTOR).forEach(hardenThinklyChatInput);
        normalizeThinklyTtsButtons();
    }

    function speakerIconSvg(size = 16) {
        return `
            <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 5L6 9H3v6h3l5 4V5z"></path>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
            </svg>
        `;
    }

    function normalizeThinklyTtsButtons(rootNode = document) {
        rootNode.querySelectorAll?.('button[id^="tts-btn-"]').forEach((button) => {
            const isPauseIcon = Boolean(button.querySelector('rect'));
            if (isPauseIcon) return;
            const hasSpeakerIcon = Boolean(button.querySelector('path[d="M11 5L6 9H3v6h3l5 4V5z"]'));
            if (button.dataset.thinklyTtsIcon === 'speaker' && hasSpeakerIcon) return;
            button.classList.add('thinkly-tts-button');
            button.setAttribute('aria-label', 'Read AI response aloud');
            button.setAttribute('title', 'Read aloud');
            button.dataset.thinklyTtsIcon = 'speaker';
            button.innerHTML = speakerIconSvg(button.closest('#expandedChatOutput') ? 18 : 16);
        });
    }

    function ensureAnalyzerHost() {
        let host = document.getElementById('thinklyAnalyzerSheetHost');
        if (host) return host;

        host = document.createElement('div');
        host.id = 'thinklyAnalyzerSheetHost';
        host.setAttribute('aria-hidden', 'true');
        host.innerHTML = `
            <div class="thinkly-analyzer-backdrop" data-thinkly-analyzer-close></div>
            <div class="thinkly-analyzer-panel" role="dialog" aria-modal="true" aria-label="AI Exam Pattern Analyzer">
                <button type="button" class="thinkly-analyzer-close" aria-label="Close AI Exam Pattern Analyzer" data-thinkly-analyzer-close>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
                <iframe title="AI Exam Pattern Analyzer" loading="eager"></iframe>
            </div>
        `;
        host.addEventListener('click', (event) => {
            if (event.target.closest('[data-thinkly-analyzer-close]')) {
                event.preventDefault();
                window.__thinklyAnalyzerSheet.close();
            }
        });
        document.body.appendChild(host);
        return host;
    }

    function isAnalyzerOpen() {
        return Boolean(window.__thinklyAnalyzerSheetOpen || document.getElementById('thinklyAnalyzerSheetHost')?.classList.contains('is-open'));
    }

    function openAnalyzerSheet() {
        const host = ensureAnalyzerHost();
        const iframe = host.querySelector('iframe');
        if (iframe) {
            if (iframe.dataset.errorBound !== 'true') {
                iframe.dataset.errorBound = 'true';
                iframe.addEventListener('error', () => {
                    window.location.href = 'aiexampatternanalyzer.html';
                });
            }
            if (!iframe.getAttribute('src')) {
                iframe.setAttribute('src', 'aiexampatternanalyzer.html');
            }
        }

        host.hidden = false;
        host.setAttribute('aria-hidden', 'false');
        window.__thinklyAnalyzerSheetOpen = true;
        document.body.classList.add('thinkly-analyzer-open');

        requestAnimationFrame(() => {
            host.classList.add('is-open');
        });

        if (!history.state || !history.state.thinklyAnalyzerSheet) {
            history.pushState({
                ...(history.state || {}),
                thinklyExpanded: true,
                thinklyAnalyzerSheet: true
            }, '', window.location.href);
        }
    }

    function closeAnalyzerSheet(options = {}) {
        const host = document.getElementById('thinklyAnalyzerSheetHost');
        if (!host || !host.classList.contains('is-open')) return;

        if (!options.fromHistory && history.state?.thinklyAnalyzerSheet) {
            history.back();
            return;
        }

        host.classList.remove('is-open');
        host.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('thinkly-analyzer-open');
        setTimeout(() => {
            if (!host.classList.contains('is-open')) {
                host.hidden = true;
                window.__thinklyAnalyzerSheetOpen = false;
            }
        }, 360);
    }

    window.openThinklyExamAnalyzerSheet = openAnalyzerSheet;
    window.__thinklyAnalyzerSheet = {
        open: openAnalyzerSheet,
        close: closeAnalyzerSheet,
        isOpen: isAnalyzerOpen
    };

    window.addEventListener('popstate', (event) => {
        if (!isAnalyzerOpen()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        closeAnalyzerSheet({ fromHistory: true });
    }, true);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hardenAllThinklyInputs, { once: true });
    } else {
        hardenAllThinklyInputs();
    }

    if ('MutationObserver' in window) {
        new MutationObserver(hardenAllThinklyInputs).observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    window.addEventListener('pageshow', hardenAllThinklyInputs);
})();
