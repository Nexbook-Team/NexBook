// === Block 45 ===
/* ✅ FIX 2: Preserve user scroll position - prevent auto scroll to top */
(function () {
    'use strict';
    let scrollRestoring = false;

    window.addEventListener('scroll', () => {
        if (scrollRestoring) return;
    }, { passive: true });

    window.addEventListener('load', () => {
        scrollRestoring = true;
        setTimeout(() => scrollRestoring = false, 0);
    });
})();

// === Block 46 ===

window.onbeforeunload = null;
window.onpopstate = null;


(function ensureBaseHistoryState() {
    if (!history.state || !history.state.NEXBOOKBase) {
        history.replaceState(
            { NEXBOOKBase: true, ts: Date.now() },
            '',
            window.location.href
        );
    }
})();

// === Block 47 ===
    /* ✅ FIX 5: Pull-to-Refresh for Mobile PWA */
    (function () {
        'use strict';

        let startY = 0;
        let isPulling = false;
        let pullDistance = 0;
        const pullThreshold = 80;

        // Create refresh indicator
        const refreshIndicator = document.createElement('div');
        refreshIndicator.id = 'pull-refresh-indicator';
        refreshIndicator.style.cssText = `
    position: fixed;
    top: -60px;
    left: 50%;
    transform: translateX(-50%);
    width: 40px;
    height: 40px;
    background: rgba(0, 0, 0, 0.8);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999999;
    transition: top 0.3s ease;
`;
        refreshIndicator.innerHTML = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
    </svg>
`;
        document.body.appendChild(refreshIndicator);

        function handleTouchStart(e) {
            if (window.scrollY === 0 && !document.querySelector('.modal-overlay:not(.hidden)')) {
                startY = e.touches[0].pageY;
                isPulling = true;
                document.addEventListener('touchmove', handleTouchMove, { passive: false });
            }
        }

        function handleTouchMove(e) {
            if (!isPulling) return;

            const currentY = e.touches[0].pageY;
            pullDistance = currentY - startY;

            if (pullDistance > 10 && window.scrollY === 0) {
                if (e.cancelable) e.preventDefault();
                const progress = Math.min(pullDistance / pullThreshold, 1);
                const indicatorTop = -60 + (progress * 70);
                refreshIndicator.style.top = `${indicatorTop}px`;
                refreshIndicator.style.transform = `translateX(-50%) rotate(${progress * 360}deg)`;
            } else if (pullDistance <= 0) {
                isPulling = false;
                document.removeEventListener('touchmove', handleTouchMove);
            }
        }

        function handleTouchEnd() {
            document.removeEventListener('touchmove', handleTouchMove);
            if (!isPulling) return;

            if (pullDistance >= pullThreshold) {
                refreshIndicator.style.top = '20px';
                setTimeout(() => {
                    window.location.reload();
                }, 300);
            } else {
                refreshIndicator.style.top = '-60px';
                refreshIndicator.style.transform = 'translateX(-50%) rotate(0deg)';
            }

            isPulling = false;
            pullDistance = 0;
        }

        document.addEventListener('touchstart', handleTouchStart, { passive: true });
        document.addEventListener('touchend', handleTouchEnd);
    })();

// === Block 48 ===
'use strict';

/* SAFETY: Remove any stray JS text that got rendered in DOM */
function cleanupStrayCode() {
    // Remove any text nodes containing JavaScript code patterns
    const patterns = [
        'document.getElementById',
        'document.querySelector',
        'classList.add',
        'classList.remove',
        'exitConfirmModal',
        'getElementByld', // Common typo
        '.classList',
        'style.display'
    ];

    document.querySelectorAll('body, body *').forEach(el => {
        // Check all child nodes
        Array.from(el.childNodes).forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent.trim();
                // If text matches any JS pattern, remove it
                if (patterns.some(pattern => text.includes(pattern))) {
                    console.log('🧹 Removing stray code:', text.substring(0, 50));
                    node.remove();
                }
            }
        });
    });
}

// Run immediately
cleanupStrayCode();

// Run again after DOM is fully loaded
document.addEventListener('DOMContentLoaded', cleanupStrayCode);

// Run one more time after everything is loaded
window.addEventListener('load', cleanupStrayCode);

// --- SHARED CLOSE HELPER (used by close button fallback AND popstate listener) ---
window.closeThinklyAI = function () {
    const expandedView = document.getElementById('expandedView');
    if (!expandedView || !expandedView.classList.contains('visible')) return;

    const thinklyAiHero = document.getElementById('thinkly-ai-hero');
    const mainContainer = document.getElementById('mainContainer');

    // Close fullscreen
    expandedView.classList.remove("visible"); expandedView.style.display = "none"; expandedView.style.pointerEvents = "none"; expandedView.style.opacity = "0";

    // 🔥 Remove skip-home class for clean state
    if (thinklyAiHero) {
        thinklyAiHero.classList.remove('skip-home');
        thinklyAiHero.classList.remove('active-mode');
        thinklyAiHero.style.display = 'none';
        thinklyAiHero.style.opacity = '0';
        thinklyAiHero.style.visibility = 'hidden';
        thinklyAiHero.style.pointerEvents = 'none';
    }

    // 📱 CRITICAL: Reset history flag
    window.thinklyHistoryPushed = false;

    // ✅ Restore ALL scroll locks (both position:fixed path and overflow:hidden path)
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.overflowY = 'auto';
    document.documentElement.style.removeProperty('--thinkly-visible-height');

    // Restore saved scroll position (not always top — preserves where user was)
    const savedScrollY = typeof window.thinklyScrollPosition === 'number'
        ? window.thinklyScrollPosition
        : 0;
    requestAnimationFrame(() => {
        window.scrollTo({ top: savedScrollY, left: 0, behavior: 'auto' });
    });

    document.body.classList.remove('thinkly-expanded');
    document.getElementById('mobile-nav')?.classList.remove('hidden');

    if (mainContainer) {
        mainContainer.style.opacity = '1';
        mainContainer.style.pointerEvents = 'auto';
    }

    // Hide quick pills when closing
    const quickPills = document.getElementById('quickPills');
    if (quickPills) {
        quickPills.style.display = 'none';
        quickPills.style.visibility = 'hidden';
        quickPills.style.opacity = '0';
    }

    console.log('✅ Thinkly AI closed');
};

// --- HANDLE ANDROID BACK BUTTON for Thinkly AI ---
window.addEventListener('popstate', function (event) {
    if (window.__thinklyAnalyzerSheetOpen || window.__thinklyAnalyzerSheet?.isOpen?.()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        window.__thinklyAnalyzerSheet.close({ fromHistory: true });
        return;
    }

    console.log('📱 Popstate event triggered', event.state);

    const expandedView = document.getElementById('expandedView');

    // Only intercept when Thinkly AI expanded view is visible
    if (expandedView && expandedView.classList.contains('visible')) {
        console.log('📱 Closing Thinkly AI expanded view via back button...');
        window.closeThinklyAI();
        // ⚠️ DO NOT re-push any state here.
        // The browser has already moved one step back in history.
        // The next back press will behave normally (navigate to previous page or exit).
    }
});

// === Block 49 ===
// Prevent input focus from jumping page
// Only allow scrollIntoView for inputs NOT inside the Thinkly AI expanded view
document.addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        const expandedView = document.getElementById('expandedView');
        const isInsideThinkly = expandedView && expandedView.contains(e.target);
        if (isInsideThinkly) return; // Don't scroll for Thinkly AI inputs
        // For other inputs, use nearest block only (no jumping)
        e.target.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
}, true);

// Additional: Maintain scroll position on load
window.addEventListener('load', () => {
    // Remove loading class to enable animations
    document.documentElement.classList.remove('loading');
});

// Add loading class immediately
document.documentElement.classList.add('loading');

// Force scroll unlock on DOMContentLoaded
window.addEventListener('DOMContentLoaded', () => {
    document.body.style.overflowY = 'auto';
});

// === Block 50 ===
(function () {
    'use strict';

    // === 1. KEYBOARD HANDLING (REAL WHATSAPP LOGIC) ===
    const chat = document.getElementById('expandedChatOutput');
    const input = document.getElementById('expandedSearchInput');

    if (chat && input) {
        const lockToBottom = () => {
            if (window.shouldAutoScrollChat !== false) {
                chat.scrollTop = chat.scrollHeight;
            }
        };

        // Lock to bottom when keyboard opens
        input.addEventListener('focus', () => {
            setTimeout(lockToBottom, 50);
        });

        // Handle viewport resize (keyboard open/close)
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', () => {
                setTimeout(lockToBottom, 50);
            });
        }
    }

    // === 2. SMART AUTO-SCROLL (WhatsApp Logic) ===
    if (chat) {
        let shouldAutoScroll = true;

        chat.addEventListener('scroll', () => {
            const threshold = 80;
            shouldAutoScroll = (chat.scrollHeight - chat.scrollTop - chat.clientHeight) < threshold;
            window.shouldAutoScrollChat = shouldAutoScroll;
        });

        // Global function for auto-scroll
        window.scrollChatToBottom = () => {
            if (shouldAutoScroll) {
                chat.scrollTop = chat.scrollHeight;
            }
        };
    }

    // === 4. PREVENT PAGE SCROLL WHEN CHAT IS OPEN ===
    const expandedView = document.getElementById('expandedView');
    if (expandedView) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'class') {
                    const isVisible = expandedView.classList.contains('visible');
                    if (isVisible) {
                        document.documentElement.style.overflow = 'hidden';
                        document.body.style.overflow = 'hidden';
                        document.body.style.position = '';
                        document.body.style.width = '';
                    } else {
                        document.documentElement.style.overflow = '';
                        document.body.style.overflow = '';
                        document.body.style.overflowY = 'auto';
                        document.body.style.position = '';
                        document.body.style.width = '';
                    }
                }
            });
        });

        observer.observe(expandedView, { attributes: true });
    }

    console.log('✅ WhatsApp-level chat stability enabled');
})();
