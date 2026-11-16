// === Clean URL Bar: No .html and NO # in address bar across entire site ===
(function normalizeUrlBar() {
    try {
        const loc = window.location;
        let path = loc.pathname;
        if (path.endsWith('.html')) {
            path = path.replace(/\.html$/, '');
            if (path === '/index') path = '/';
        }

        const initialHash = loc.hash;
        // Instantly clean the address bar of any .html or #hash before first paint
        if (loc.pathname.endsWith('.html') || initialHash) {
            window.history.replaceState(null, '', path + loc.search);
        }

        // If landing with a target hash (e.g. #recognition or #browse-courses), scroll smoothly
        if (initialHash && initialHash.length > 1 && initialHash !== '#_') {
            const scrollToInitial = () => {
                try {
                    const targetId = initialHash.replace(/^#/, '');
                    const targetEl = document.getElementById(targetId) || document.querySelector(initialHash);
                    if (targetEl) {
                        setTimeout(() => {
                            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 80);
                    }
                } catch (e) {}
            };
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', scrollToInitial, { once: true });
            } else {
                scrollToInitial();
            }
        }

        // Check if coming from a cross-page link that saved a scroll target
        const pendingScroll = sessionStorage.getItem('nb_scroll_to');
        if (pendingScroll) {
            sessionStorage.removeItem('nb_scroll_to');
            const handlePendingScroll = () => {
                try {
                    const el = document.getElementById(pendingScroll) || document.querySelector('#' + pendingScroll);
                    if (el) {
                        setTimeout(() => {
                            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 100);
                    }
                } catch (e) {}
            };
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', handlePendingScroll, { once: true });
            } else {
                handlePendingScroll();
            }
        }

        // Global link interceptor: Prevent # from EVER showing in URL bar
        document.addEventListener('click', (e) => {
            const a = e.target.closest('a');
            if (!a) return;
            const href = a.getAttribute('href');
            if (!href) return;

            // Empty or placeholder hashes
            if (href === '#' || href === '#_') {
                e.preventDefault();
                return;
            }

            // In-page hash link (e.g. #browse-courses, #academy-x, #study-material, #top)
            if (href.startsWith('#')) {
                e.preventDefault();
                const targetId = href.replace(/^#/, '');
                if (targetId === 'top') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    const el = document.getElementById(targetId) || document.querySelector(href);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
                if (window.location.hash) {
                    window.history.replaceState(null, '', window.location.pathname + window.location.search);
                }
                return;
            }

            // Cross-page link with hash (e.g. /about-us#recognition, /#study-material)
            if (href.includes('#')) {
                const parts = href.split('#');
                const targetPath = parts[0].replace(/\.html$/, '') || '/';
                const targetHash = parts[1];
                const currentPath = window.location.pathname.replace(/\.html$/, '') || '/';

                // If pointing to current page
                if (targetPath === '' || targetPath === currentPath || (targetPath === '/' && currentPath === '/')) {
                    e.preventDefault();
                    if (targetHash) {
                        const el = document.getElementById(targetHash) || document.querySelector('#' + targetHash);
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                    if (window.location.hash) {
                        window.history.replaceState(null, '', window.location.pathname + window.location.search);
                    }
                    return;
                }

                // If navigating to another page with a hash: save scroll target & navigate clean
                e.preventDefault();
                if (targetHash) {
                    sessionStorage.setItem('nb_scroll_to', targetHash);
                }
                window.location.href = targetPath;
            }
        }, { passive: false });

        // Extra safeguard: catch any accidental hash changes
        window.addEventListener('hashchange', () => {
            try {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
            } catch (e) {}
        });
    } catch (e) {}
})();

// === Block 0 ===
/* Jaise hi saare fonts load ho jayenge, ye class add kar dega aur icons show ho jayenge */
document.fonts.ready.then(() => {
    document.documentElement.classList.add('fonts-loaded');
});

// === Block 1 ===
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-HC2QQS5D59');

// === Block 3 ===
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

// 🔥 GLOBAL SCROLL TRACKING
let lastScrollY = 0;
let pageRestored = false;
const navigationEntry = performance.getEntriesByType('navigation')[0] || null;
// Track keyboard open state (Android: keyboard shrinks visualViewport.height)
let _isKeyboardOpen = false;
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
        _isKeyboardOpen = window.visualViewport.height < (window.innerHeight * 0.85);
    }, { passive: true });
}

let _scrollTimeout;
function saveScroll() {
    // Don't save scroll when modal is open or keyboard is open (Android)
    if (document.body.classList.contains('modal-open')) return;
    if (_isKeyboardOpen) return; // Keyboard shrinks viewport — position is unreliable

    lastScrollY = window.scrollY || document.documentElement.scrollTop;

    if (_scrollTimeout) {
        clearTimeout(_scrollTimeout);
    }
    _scrollTimeout = setTimeout(() => {
        sessionStorage.setItem("scrollY", lastScrollY);
    }, 150);
}

// Save scroll position — debounced to avoid work every frame
window.addEventListener("scroll", saveScroll, { passive: true });

// 🔥 RESTORE SCROLL ON DOM READY (No forced top jump)
document.addEventListener('DOMContentLoaded', () => {
    if (!sessionStorage.getItem("hasLoadedOnce")) {
        sessionStorage.setItem("hasLoadedOnce", "true");
        return;
    }
    // Don't restore scroll here - wait for full page load to avoid layout shift jumps
});

// 🔥 RESTORE SCROLL AFTER FULL LOAD (prevents 2-second auto-scroll jump)
window.addEventListener('load', () => {
    const shouldRestoreScroll = navigationEntry && (navigationEntry.type === 'reload' || navigationEntry.type === 'back_forward');
    if (!shouldRestoreScroll) {
        sessionStorage.removeItem('scrollY');
        return;
    }

    const savedScroll = sessionStorage.getItem('scrollY');
    // Only restore if we have a saved position and haven't scrolled already
    if (savedScroll !== null && window.scrollY === 0) {
        // Use requestAnimationFrame to let the layout settle
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                window.scrollTo(0, parseInt(savedScroll, 10));
            });
        });
    }
});

// 🔥 HANDLE BACK/FORWARD NAVIGATION (BFCache)
window.addEventListener('pageshow', (e) => {
    const isHistoryNavigation = e.persisted || navigationEntry?.type === 'back_forward';
    if (isHistoryNavigation && !pageRestored) {
        pageRestored = true;
        const savedScroll = sessionStorage.getItem("scrollY");
        if (savedScroll !== null) {
            requestAnimationFrame(() => {
                window.scrollTo(0, parseInt(savedScroll, 10));
            });
        }
    }
});

// 🔥 GLOBAL MODAL HELPERS (NO JUMP — overflow-only, no position:fixed)
window.openModalWithFreeze = function () {
    if (document.body.classList.contains('modal-open')) return;
    document.body.classList.add('modal-open');
};

window.closeModalWithRestore = function () {
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.overflowY = 'auto';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    document.documentElement.style.overflow = '';
};

// === Block 4 ===
document.documentElement.classList.add('preload');
window.addEventListener('load', () => {
    document.documentElement.classList.remove('preload');
});

// === Block 5 ===
/**
 * Dynamically injects a <script> tag into the DOM.
 * Returns a Promise that resolves when the script loads.
 * Deduplicates: if the same URL was already loaded, resolves immediately.
 */
const _loadedScripts = new Set();

function loadLibrary(url) {
    if (_loadedScripts.has(url)) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url;
        script.async = true;
        script.onload = () => { _loadedScripts.add(url); resolve(); };
        script.onerror = () => reject(new Error(`Failed to load: ${url}`));
        document.head.appendChild(script);
    });
}

/**
 * Load multiple scripts in order (sequential) — needed when libs depend on each other.
 */
function loadLibrariesSequential(urls) {
    return urls.reduce((chain, url) => chain.then(() => loadLibrary(url)), Promise.resolve());
}

/**
 * Load multiple independent scripts in parallel.
 */
function loadLibrariesParallel(urls) {
    return Promise.all(urls.map(loadLibrary));
}

// ── Feature-specific loaders ───────────────────────────

/** Confetti — loaded on first showSuccessModal call */
let _confettiReady = null;
function loadConfetti() {
    if (!_confettiReady) {
        _confettiReady = loadLibrary('https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.2/dist/confetti.browser.min.js');
    }
    return _confettiReady;
}

/** Chart.js — loaded when leaderboard profile card is clicked */
let _chartReady = null;
function loadChartJS() {
    if (!_chartReady) {
        _chartReady = loadLibrary('https://cdn.jsdelivr.net/npm/chart.js@^4');
    }
    return _chartReady;
}

/** GSAP + ScrollTrigger + React + ReactDOM + Babel — loaded when About Us section nears viewport */
let _aboutUsReady = null;
function loadAboutUsLibs() {
    if (!_aboutUsReady) {
        _aboutUsReady = loadLibrariesSequential([
            'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js',
            'https://unpkg.com/react@18/umd/react.production.min.js',
            'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
            'https://unpkg.com/@babel/standalone/babel.min.js'
        ]);
    }
    return _aboutUsReady;
}

/** html2canvas + jsPDF — loaded on "Download Invoice" click */
let _pdfReady = null;
function loadPdfLibs() {
    if (!_pdfReady) {
        _pdfReady = loadLibrariesParallel([
            'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
        ]);
    }
    return _pdfReady;
}

/** Marked.js — pre-loaded via <head> script; this is kept as fallback */
let _markedReady = null;
function loadMarked() {
    // Already loaded by the head <script> tag — return resolved promise
    if (typeof marked !== 'undefined') return Promise.resolve();
    if (!_markedReady) {
        _markedReady = loadLibrary('https://cdn.jsdelivr.net/npm/marked/marked.min.js');
    }
    return _markedReady;
}

// ── Trigger: Lazy-load About Us libs via IntersectionObserver ──
document.addEventListener('DOMContentLoaded', () => {
    const aboutTarget = document.getElementById('about-us-animated-title')
        || document.getElementById('about-us-animated-title-desktop');
    if (aboutTarget) {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    obs.disconnect();
                    loadAboutUsLibs().then(() => {
                        // Execute the Babel script after libs are ready
                        const babelScripts = document.querySelectorAll('script[type="text/babel"][data-lazy="about-us"]');
                        babelScripts.forEach(s => {
                            window.Babel.transformScriptTags();
                        });
                        // Also init the explosive title & search bar GSAP animations
                        initGsapScrollAnimations();
                    }).catch(err => console.error('About Us libs failed:', err));
                }
            });
        }, { rootMargin: '200px' }); // Start loading 200px before it enters viewport
        observer.observe(aboutTarget);
    }
});

/** Called after GSAP loads to set up the explosive-title and search bar animations */
function initGsapScrollAnimations() {
    const explosiveTitle = document.querySelector('.explosive-title');
    if (explosiveTitle && typeof gsap !== 'undefined') {
        gsap.to(explosiveTitle, {
            scrollTrigger: {
                trigger: explosiveTitle,
                start: 'top 80%',
                end: 'bottom 20%',
                toggleActions: 'play reverse play reverse',
                onToggle: (self) => {
                    explosiveTitle.classList.toggle('is-bursting', self.isActive);
                }
            }
        });
    }
    const thinklySearchBar = document.querySelector('#searchBarWrapper');
    if (thinklySearchBar && typeof gsap !== 'undefined') {
        gsap.to(thinklySearchBar, {
            scrollTrigger: {
                trigger: thinklySearchBar,
                start: 'top 80%',
                end: 'bottom 20%',
                toggleActions: 'play reverse play reverse',
                onToggle: (self) => {
                    thinklySearchBar.classList.toggle('is-bursting', self.isActive);
                }
            }
        });
    }
}

// === Block 6 ===
// 🚀 INSTANT - NO LOADER AT ALL
(function () {
    var l = document.getElementById('page-loader');
    if (l) l.remove();
})();

// Lazy loading for all images
document.addEventListener('DOMContentLoaded', () => {
    const images = document.querySelectorAll('img');
    images.forEach(img => {
        if (!img.hasAttribute('loading')) {
            img.setAttribute('loading', 'lazy');
        }
    });
});
