// === Block 23 ===
(function () {
    // ===================================
    // PWA INSTALLATION STATE MANAGER
    // ===================================
    const PWA_INSTALL_KEY = 'NEXBOOK-pwa-installed';
    const PWA_DISMISS_KEY = 'NEXBOOK-pwa-dismissed';

    // Check if PWA is installed
    function isPWAInstalled() {
        // Check localStorage
        if (localStorage.getItem(PWA_INSTALL_KEY) === 'true') {
            return true;
        }

        // Check if running in standalone mode
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;

        if (isStandalone) {
            // Store the fact that it's installed
            localStorage.setItem(PWA_INSTALL_KEY, 'true');
            return true;
        }

        return false;
    }

    // Mark PWA as installed
    function markPWAInstalled() {
        localStorage.setItem(PWA_INSTALL_KEY, 'true');
        console.log('✅ [PWA] Marked as installed');
        hideAllInstallButtons();
    }

    // Hide all install buttons across the app
    function hideAllInstallButtons() {
        const menuInstallBtn = document.getElementById('menuInstallApp');
        const popup = document.getElementById('pwa-install-popup');

        if (menuInstallBtn) {
            menuInstallBtn.style.display = 'none';
            console.log('🔒 [PWA] Menu install button hidden');
        }

        if (popup) {
            popup.style.display = 'none';
            console.log('🔒 [PWA] Install popup hidden');
        }
    }

    // Show install buttons (only if not installed)
    function showInstallButtons() {
        if (isPWAInstalled()) {
            hideAllInstallButtons();
            return;
        }

        const menuInstallBtn = document.getElementById('menuInstallApp');
        if (menuInstallBtn) {
            menuInstallBtn.style.display = 'flex';
        }
    }

    // Initial check on page load
    if (isPWAInstalled()) {
        console.log('🔒 [PWA] Already installed - hiding install options');
        hideAllInstallButtons();
    }

    // Global variable to store the install prompt
    let deferredPrompt;

    const popup = document.getElementById('pwa-install-popup');
    const installBtn = document.getElementById('pwa-install-btn');
    const closeBtn = document.getElementById('pwa-close-btn');

    // Check if already dismissed
    const dismissed = sessionStorage.getItem('pwa-popup-dismissed');

    // Handle close button
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            popup.style.transform = 'translateX(-50%) translateY(150%)';
            setTimeout(() => { popup.style.display = 'none'; }, 400);
            sessionStorage.setItem('pwa-popup-dismissed', 'true');
        });
    }

    // 1. Capture the event immediately
    window.addEventListener('beforeinstallprompt', (e) => {
        console.log('[PWA] beforeinstallprompt event fired');

        // Check if already installed
        if (isPWAInstalled()) {
            console.log('🔒 [PWA] Already installed - ignoring prompt');
            return;
        }

        e.preventDefault(); // Prevent Chrome's mini-infobar
        deferredPrompt = e; // Stash the event
        window.deferredPrompt = e; // Make it globally accessible
        console.log("✅ PWA Install Prompt captured and ready");

        // Show install button in menu only if not installed
        showInstallButtons();

        // ✅ FIX 3: Removed auto-show popup delay - no more interruptions!
        // Users can still install via menu button if they want
    });

    // 2. Function for the Hamburger Menu "Install App" button
    // Override the stub function with full implementation
    window.installPWA = async function () {
        console.log('[PWA] Install button clicked (full implementation)');

        // Check if already installed
        if (isPWAInstalled()) {
            console.log('🔒 [PWA] Already installed');
            if (typeof showToast === 'function') {
                showToast('✅ NEXBOOKis already installed!');
            }
            hideAllInstallButtons();
            return;
        }

        console.log('[PWA] Deferred prompt available:', !!deferredPrompt);
        console.log('[PWA] Window deferred prompt:', !!window.deferredPrompt);

        // Use global deferredPrompt if available
        const promptToUse = deferredPrompt || window.deferredPrompt;

        if (promptToUse) {
            console.log('[PWA] Showing install prompt...');
            try {
                promptToUse.prompt();

                const { outcome } = await promptToUse.userChoice;
                console.log('[PWA] User choice:', outcome);

                if (outcome === 'accepted') {
                    console.log('✅ User accepted the install prompt');

                    // Mark as installed immediately
                    markPWAInstalled();

                    if (typeof showToast === 'function') {
                        showToast('✅ Installing NEXBOOK...');
                    }
                } else {
                    console.log('❌ User dismissed the install prompt');
                    if (typeof showToast === 'function') {
                        showToast('Installation cancelled');
                    }
                }
                deferredPrompt = null;
                window.deferredPrompt = null;
            } catch (err) {
                console.error('[PWA] Error in install prompt:', err);
                if (typeof showToast === 'function') {
                    showToast('Please try again', true);
                }
            }
        } else {
            console.log('[PWA] No deferred prompt available');
            // Show platform-specific instructions
            const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
            const isAndroid = /Android/.test(navigator.userAgent);

            if (isIOS && typeof showToast === 'function') {
                showToast('📱 Tap Share button, then "Add to Home Screen"');
            } else if (isAndroid && typeof showToast === 'function') {
                showToast('📱 Tap menu (⋮), then "Install app"');
            } else if (typeof showToast === 'function') {
                showToast('Please use Chrome, Edge, or Safari');
            }
        }
    };

    // Mark PWA system as ready
    window.pwaReady = true;
    console.log('✅ [PWA] System ready');

    // Handle install button click
    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            popup.style.transform = 'translateX(-50%) translateY(150%)';
            setTimeout(() => { popup.style.display = 'none'; }, 400);
            installPWA();
        });
    }

    // Check if app is already installed
    window.addEventListener('appinstalled', (evt) => {
        console.log('✅ [PWA] App installed successfully!');

        // Mark as installed and hide all install buttons
        markPWAInstalled();

        // Hide popup with animation
        if (popup) {
            popup.style.transform = 'translateX(-50%) translateY(150%)';
            setTimeout(() => { popup.style.display = 'none'; }, 400);
        }

        // Show success message
        if (typeof showToast === 'function') {
            showToast('✅ NEXBOOKinstalled successfully!');
        }
    });

    // Detect if already running as PWA
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isStandalone) {
        console.log('[PWA] Running in standalone mode');
        markPWAInstalled();
    }
})();

// === Block 24 ===
(function () {
    const autoPopup = document.getElementById('auto-welcome-popup');
    const closeBtn = document.getElementById('auto-popup-close-btn');
    const installBtn = document.getElementById('auto-popup-install-btn');

    // Auto-popup disabled - no longer shows automatically
    // Users can still manually install via browser or other triggers

    console.log('[Auto PWA Popup] Auto-show disabled');

    // Install button handler
    if (installBtn) {
        installBtn.addEventListener('click', () => {
            console.log('[Auto PWA Popup] User clicked install');

            // Close popup first
            localStorage.setItem('pwa-auto-popup-shown', 'true');
            if (autoPopup) {
                autoPopup.style.opacity = '0';
                setTimeout(() => {
                    autoPopup.style.display = 'none';
                }, 300);
            }

            // Trigger PWA install
            if (typeof window.installPWA === 'function') {
                window.installPWA();
            } else {
                console.log('[Auto PWA Popup] Install function not available yet');
            }
        });
    }

    // Close button handler
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            console.log('[Auto PWA Popup] User closed popup');

            // Mark as shown in localStorage
            localStorage.setItem('pwa-auto-popup-shown', 'true');

            // Fade out
            if (autoPopup) {
                autoPopup.style.opacity = '0';
                setTimeout(() => {
                    autoPopup.style.display = 'none';
                }, 300);
            }
        });
    }

    // Close on backdrop click
    if (autoPopup) {
        autoPopup.addEventListener('click', (e) => {
            if (e.target === autoPopup) {
                console.log('[Auto PWA Popup] Closed via backdrop click');
                localStorage.setItem('pwa-auto-popup-shown', 'true');
                autoPopup.style.opacity = '0';
                setTimeout(() => {
                    autoPopup.style.display = 'none';
                }, 300);
            }
        });
    }
})();

// === Block 25 ===

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' })
            .then((registration) => {
                console.log('✅ [PWA] Service Worker registered successfully');
                console.log('[PWA] Scope:', registration.scope);
                console.log('[PWA] Active:', !!registration.active);

                // Check for updates every 60 seconds
                setInterval(() => {
                    registration.update();
                }, 60000);

                // Check for updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    console.log('🔄 [PWA] New Service Worker found, installing...');

                    newWorker.addEventListener('statechange', () => {
                        console.log('[PWA] Service Worker state:', newWorker.state);

                        if (newWorker.state === 'installed') {
                            if (navigator.serviceWorker.controller) {
                                // नया version available है
                                console.log('🆕 [PWA] New content available, please refresh.');

                                // User को update notification दिखाएं
                                if (typeof showToast === 'function') {
                                    showToast('New version available! Refresh to update.', 'info');
                                }

                                // Optional: Auto-update के लिए uncomment करें
                                // setTimeout(() => {
                                //     newWorker.postMessage({ type: 'SKIP_WAITING' });
                                //     window.location.reload();
                                // }, 3000);

                            } else {
                                // पहली बार install हो रहा है
                                console.log('✅ [PWA] Content is cached for offline use.');
                            }
                        }
                    });
                });
            })
            .catch((error) => {
                console.error('❌ [PWA] Service Worker registration failed:', error);
                console.error('[PWA] Error details:', {
                    message: error.message,
                    stack: error.stack
                });
            });
    });

    // Handle service worker controller change (automatic reload on update)
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
            console.log('🔄 [PWA] Service Worker controller changed, reloading...');
            refreshing = true;
            // window.location.reload(); // Removed to prevent infinite reload loop
        }
    });
} else {
    console.warn('⚠️ [PWA] Service Workers are not supported in this browser');
}


function isPWAMode() {
    return window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
}

if (isPWAMode()) {
    console.log('📱 [PWA] Running in standalone mode');
    document.body.classList.add('pwa-mode');

    // Initialize PWA-specific features
    setTimeout(() => initPWAPDFViewer(), 100);
} else {
    console.log('🌐 [PWA] Running in browser mode');
}


function initPWAPDFViewer() {
    console.log('📄 [PWA] Initializing in-app PDF viewer');

    const pdfModal = document.getElementById('pdfViewerModal');
    const pdfFrame = document.getElementById('pdfViewerFrame');
    const pdfTitle = document.getElementById('pdfViewerTitle');
    const pdfLoader = document.getElementById('pdfViewerLoader');
    const closeBtn = document.getElementById('closePdfViewer');
    const openNewTabBtn = document.getElementById('openInNewTab');

    if (!pdfModal) {
        console.warn('⚠️ PDF viewer modal not found');
        return;
    }

    let currentPdfState = null;

    // Open PDF in viewer
    window.openPDFViewer = function (url, title) {
        console.log('📄 Opening PDF:', title);

        // Save current state
        currentPdfState = {
            url: url,
            title: title,
            scrollY: window.scrollY,
            previousState: history.state
        };

        // Update UI
        pdfTitle.textContent = title;
        openNewTabBtn.href = url;
        pdfLoader.classList.remove('hidden');
        pdfModal.classList.remove('hidden');

        // Hide mobile nav immediately to prevent flicker
        const mobileNav = document.getElementById('mobile-nav');
        if (mobileNav) {
            mobileNav.style.display = 'none';
            mobileNav.setAttribute('data-pdf-hidden', 'true');
        }

        // Lock body scroll
        document.body.style.overflow = 'hidden';

        // Load PDF with Google Drive viewer
        const viewerUrl = `https://drive.google.com/viewerng/viewer?embedded=true&url=${encodeURIComponent(url)}`;
        pdfFrame.src = viewerUrl;

        // Hide loader when loaded
        pdfFrame.onload = function () {
            pdfLoader.classList.add('hidden');
        };

        // Push to history
        history.pushState(
            {
                type: 'pdfViewer',
                url: url,
                title: title,
                scrollY: currentPdfState.scrollY
            },
            '',
            window.location.pathname + '#pdf'
        );
    };

    // Close PDF viewer
    window.closePDFViewer = function (fromHistory = false) {
        console.log('📄 Closing PDF viewer');

        pdfModal.classList.add('hidden');
        pdfFrame.src = '';
        document.body.style.overflow = '';

        // Restore mobile nav (hidden during PDF view)
        const mobileNav = document.getElementById('mobile-nav');
        if (mobileNav && mobileNav.getAttribute('data-pdf-hidden') === 'true') {
            mobileNav.style.display = '';
            mobileNav.removeAttribute('data-pdf-hidden');
        }

        // Restore scroll position
        if (currentPdfState && currentPdfState.scrollY !== undefined) {
            requestAnimationFrame(() => {
                window.scrollTo({
                    top: currentPdfState.scrollY,
                    left: 0,
                    behavior: 'instant'
                });
            });
        }

        currentPdfState = null;

        // Go back in history if not already handling popstate
        if (!fromHistory) {
            history.back();
        }
    };

    // Close button handler
    if (closeBtn) {
        closeBtn.addEventListener('click', () => closePDFViewer());
    }

    // Intercept PDF link clicks
    document.addEventListener('click', function (e) {
        const target = e.target.closest('a.pdf-link');
        if (target && isPWAMode()) {
            const url = target.getAttribute('data-pdf-url') || target.href;
            const title = target.getAttribute('data-pdf-title') || 'PDF Document';

            // Drive / Docs links — do NOT preventDefault.
            // Let the native target="_blank" on the anchor handle it,
            // which matches website behaviour exactly (opens in Chrome/Drive app).
            const isDriveLink = url.includes('drive.google.com') || url.includes('docs.google.com');
            if (isDriveLink) {
                return; // native anchor click proceeds normally
            }

            // Non-Drive PDFs → open in in-app viewer
            e.preventDefault();
            openPDFViewer(url, title);
        }
    }, true);

    console.log('✅ [PWA] PDF viewer initialized');
}

console.log('✅ [PWA] Android back button handled by ModalManager');
console.log('🚀 [PWA] NEXBOOKPWA initialized successfully!');

// === Block 26 ===
(function () {
    'use strict';
    var overlay = document.getElementById('drive-loader-overlay');
    var killTimer = null;
    var blurCb = null;

    function _isDriveUrl(url) {
        return url && (
            url.indexOf('drive.google.com') !== -1 ||
            url.indexOf('docs.google.com') !== -1
        );
    }

    function showDriveLoader() {
        clearTimeout(killTimer);
        if (blurCb) window.removeEventListener('blur', blurCb);

        overlay.classList.add('dl-active');

        // Kill as soon as browser focus leaves (Drive popup/tab opens)
        blurCb = function () {
            clearTimeout(killTimer);
            // Instant kill to make it as fast as possible
            hideDriveLoader();
            window.removeEventListener('blur', blurCb);
            blurCb = null;
        };
        window.addEventListener('blur', blurCb);

        // Safety net: hide after 1.5 s even if blur never fires
        killTimer = setTimeout(function () {
            hideDriveLoader();
            if (blurCb) { window.removeEventListener('blur', blurCb); blurCb = null; }
        }, 1500);
    }

    function hideDriveLoader() {
        overlay.classList.remove('dl-active');
        clearTimeout(killTimer);
    }

    // ─── Intercept window.open ───────────────────────────────────
    var _origOpen = window.open.bind(window);
    window.open = function (url, target, features) {
        if (_isDriveUrl(url)) showDriveLoader();
        return _origOpen(url, target, features);
    };

    // ─── Intercept anchor clicks (capture phase = immediate) ─────
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (a) {
            var href = a.getAttribute('href') || '';
            if (_isDriveUrl(href)) {
                showDriveLoader();
            }
        }
    }, true);

    // Expose helpers for manual use if needed
    window._showDriveLoader = showDriveLoader;
    window._hideDriveLoader = hideDriveLoader;
})();

// === Block 27 ===
document.addEventListener('DOMContentLoaded', () => {
    // Settings Modal - Close button
    const closeSettingsBtn = document.getElementById('closeSettingsModalBtn');
    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            ModalManager.close('settingsModal');
        });
    }

    // Settings Modal - Legal & About button (delegated for lazy-mounted modal)
    document.addEventListener('click', (event) => {
        const legalAboutBtn = event.target.closest('#legalAboutBtn');
        if (!legalAboutBtn) return;
        ModalManager.close('settingsModal');
        showToast('Legal & About page coming soon!', 'info');
    });

    // Feedback Modal - Close button
    const closeFeedbackBtn = document.getElementById('closeFeedbackModalBtn');
    if (closeFeedbackBtn) {
        closeFeedbackBtn.addEventListener('click', () => {
            ModalManager.close('feedbackModal');
        });
    }

    // Feedback Modal - Cancel button
    const cancelFeedbackBtn = document.getElementById('cancelFeedbackBtn');
    if (cancelFeedbackBtn) {
        cancelFeedbackBtn.addEventListener('click', () => {
            ModalManager.close('feedbackModal');
        });
    }

    // Feedback Modal - Star Rating Logic
    const stars = document.querySelectorAll('#feedbackModal .star');
    const ratingInput = document.getElementById('rating-value');
    if (stars && ratingInput) {
        stars.forEach(star => {
            star.addEventListener('click', () => {
                const value = star.dataset.value;
                ratingInput.value = value;
                // Update star appearance
                stars.forEach(s => {
                    if (s.dataset.value <= value) {
                        s.style.filter = 'none';
                        s.style.opacity = '1';
                    } else {
                        s.style.filter = 'grayscale(100%)';
                        s.style.opacity = '0.5';
                    }
                });
            });
        });
    }
});

// === Block 28 ===
document.addEventListener('DOMContentLoaded', () => {
    let deferredPrompt;
    const pwaPopup = document.getElementById('pwaInstallPopup');
    const installBtn = document.getElementById('pwaInstallBtn');
    const closeBtn = document.getElementById('pwaCloseBtn');
    let autoCloseTimer;

    // Function to hide the popup smoothly
    function hidePwaPopup() {
        pwaPopup.classList.add('translate-y-[150%]');
        pwaPopup.classList.remove('translate-y-0');
        setTimeout(() => { pwaPopup.classList.add('hidden'); }, 500);
    }

    // Function to show the popup and set 4-second auto-close timer
    function showPwaPopup() {
        if (sessionStorage.getItem('pwaDismissed') || sessionStorage.getItem('pwaShownThisSession')) return;
        if (window.matchMedia('(display-mode: standalone)').matches) return;

        console.log("🎉 [PWA] Showing install popup");
        sessionStorage.setItem('pwaShownThisSession', 'true');

        pwaPopup.classList.remove('hidden');
        setTimeout(() => {
            pwaPopup.classList.remove('translate-y-[150%]');
            pwaPopup.classList.add('translate-y-0');
        }, 10);

        // Auto close after 4 seconds
        autoCloseTimer = setTimeout(() => { hidePwaPopup(); }, 4000);
    }

    // 1. Capture the install prompt event
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        console.log("✅ [PWA] Ready to install");
        showPwaPopup();
    });

    // 3. Install Button Click
    installBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
            console.log("📲 [PWA] User clicked Install");
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            console.log(`✅ [PWA] User response: ${outcome}`);
            deferredPrompt = null;
            hidePwaPopup();
        }
    });

    // 4. Close Button Click
    closeBtn.addEventListener('click', () => {
        clearTimeout(autoCloseTimer);
        console.log("❌ [PWA] User dismissed install popup");
        hidePwaPopup();
        sessionStorage.setItem('pwaDismissed', 'true');
    });

    // 5. Backdrop Click - close when clicking outside the card
    if (pwaPopup) {
        pwaPopup.addEventListener('click', (e) => {
            // If the click target is the outer wrapper (not the card inside), close
            if (e.target === pwaPopup) {
                hidePwaPopup();
                sessionStorage.setItem('pwaDismissed', 'true');
            }
        });
    }

    function hidePwaPopup() {
        pwaPopup.classList.add('translate-y-[150%]');
        setTimeout(() => {
            pwaPopup.classList.add('hidden');
        }, 500);
    }
});

// About Us links now navigate to about-us.html (separate page)

// === Block 29 ===
        // --- GLOBAL SHARE FUNCTION ---
        window.shareResource = async function (fileName, type, degree, subject) {
            console.log('📤 Share clicked:', { fileName, type, degree, subject });

            // 1. Create a "Deep Link" to your website with parameters
            const baseUrl = 'https://NEXBOOK.tech';
            const shareUrl = `${baseUrl}/?section=${encodeURIComponent(type)}&degree=${encodeURIComponent(degree || '')}&subject=${encodeURIComponent(subject || '')}`;

            // 2. Create the Powerful Share Message with Full Details
            const shareTitle = "🎓 Every STUDENT – THIS IS FOR YOU 🔥";
            const shareText = `📄 ${fileName}

✨ FOR Every STUDENTS — BY SENIORS ✨

Padhai ki tension khatam! 🥳 Sab kuch ek hi jagah:

📚 10+ Years PYQs (Solved)
📖 5000+ Free PDFs & Notes
✍️ Assignments & Practicals
📗 Free Books (Library ka kharcha bachaao!)

🛑 Everything is FREE. No Catch. No Drama.
🎁 A Gift for every Students.

🔗 Tap to Access Everything:
👉 NEXBOOK.tech

🔗 View & Download here: ${shareUrl}`;

            // 3. Trigger Native Share (Mobile only - NO clipboard fallback)
            if (navigator.share) {
                try {
                    await navigator.share({
                        title: shareTitle,
                        text: shareText,
                        url: shareUrl
                    });
                    console.log('✅ Share successful');
                    if (typeof showToast === 'function') {
                        showToast('✅ Shared successfully!');
                    }
                } catch (err) {
                    if (err.name !== 'AbortError') {
                        console.error('Share failed:', err);
                        if (typeof showToast === 'function') {
                            showToast('Share failed. Please try again.', true);
                        }
                    } else {
                        console.log('Share cancelled by user');
                    }
                }
            } else {
                // Native share not available
                if (typeof showToast === 'function') {
                    showToast('Share not supported on this device', true);
                }
            }
        };

        // --- HANDLE DEEP LINKS ON PAGE LOAD ---
        // This opens the correct modal when someone clicks the shared link
        document.addEventListener('DOMContentLoaded', () => {
            const params = new URLSearchParams(window.location.search);
            const section = params.get('section');
            const degree = params.get('degree');
            const subject = params.get('subject');

            if (section) {
                // Wait a moment for app to load
                setTimeout(() => {
                    // Open the Unified Modal
                    if (typeof openUnifiedModal === 'function') {
                        openUnifiedModal(section);

                        // Set state if specific filters exist
                        if (degree) {
                            unifiedModalState.selectedDegree = degree;
                            if (subject) {
                                unifiedModalState.selectedSubject = subject;
                            }
                            // Re-render to show the specific files
                            renderUnifiedModal();
                        }

                        if (typeof showToast === 'function') {
                            showToast(`Opened ${section.toUpperCase()} section for you!`);
                        } else {
                            console.log(`Opened ${section.toUpperCase()} section for you!`);
                        }
                    }
                }, 800); // 800ms delay to ensure data is loaded
            }
        });
