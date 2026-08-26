// === Block 13 ===
// --- OPTIMIZED: Instant Loader Hide on DOM Ready ---
// 📱 CRITICAL: Android/Mobile Back Button Handler for Thinkly AI
// Delegates to the shared closeThinklyAI() helper which handles ALL
// scroll-lock paths (position:fixed & overflow:hidden).
window.addEventListener('popstate', function (event) {
    if (window.__thinklyAnalyzerSheetOpen || window.__thinklyAnalyzerSheet?.isOpen?.()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        window.__thinklyAnalyzerSheet.close({ fromHistory: true });
        return;
    }

    const expandedView = document.querySelector('#thinkly-ai-hero #expandedView');
    if (expandedView && expandedView.classList.contains('visible')) {
        console.log('📱 Back button pressed - closing Thinkly AI');
        if (typeof window.closeThinklyAI === 'function') {
            window.closeThinklyAI();
        } else {
            // Inline fallback (covers position:fixed path too)
            expandedView.classList.remove("visible"); expandedView.style.display = "none"; expandedView.style.pointerEvents = "none"; expandedView.style.opacity = "0";
            const hero = document.getElementById('thinkly-ai-hero');
            if (hero) hero.classList.remove('skip-home');
            window.thinklyHistoryPushed = false;
            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.left = '';
            document.body.style.right = '';
            document.body.style.width = '';
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
            document.documentElement.style.removeProperty('--thinkly-visible-height');
            requestAnimationFrame(() => {
                window.scrollTo({ top: window.thinklyScrollPosition || 0, left: 0, behavior: 'auto' });
            });
            document.body.classList.remove('thinkly-expanded');
            document.getElementById('mobile-nav')?.classList.remove('hidden');
            const quickPills = document.getElementById('quickPills');
            if (quickPills) { quickPills.style.display = 'none'; quickPills.style.visibility = 'hidden'; quickPills.style.opacity = '0'; }
        }
        console.log('✅ Thinkly AI closed via back button');
    }
});

// --- Connection Status Handler ---
document.addEventListener('DOMContentLoaded', () => {
    const connectionAlert = document.getElementById('connection-alert');

    const updateConnectionStatus = () => {
        if (navigator.onLine) {
            connectionAlert.classList.remove('show');
        } else {
            connectionAlert.classList.add('show');
        }
    };

    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);

    // Initial check on page load
    updateConnectionStatus();
});

// Viewport sizing is handled by initThinklyMobileController near the end of the file.
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => { }, { passive: true });
}

// === Block 15 ===
// Buy Books Modal Handler - Using iframe for complete isolation
(function () {
    const buyModal = document.getElementById('buyBooksModal');
    const buyContainer = document.getElementById('buyBooksContainer');
    let iframeCreated = false;
    // The logic that intercepted the click on the [data-item="buy"] button has been removed.
    // The button will now navigate to `buy-books.html` as intended by its `href` attribute.
    // The modal functions are preserved in case they are needed by other parts of the application.

    let savedScrollPosition = 0;

    function openBuyBooksModal() {
        // Save current scroll position
        savedScrollPosition = window.scrollY;
        buyModal.classList.add('active');
        openModalWithFreeze(); // Apple-style freeze
    }

    function closeBuyBooksModal() {
        // First remove modal visibility
        buyModal.classList.remove('active');
        closeModalWithRestore(); // Apple-style restore
    }

    function createBuyBooksIframe() {
        const loader = document.getElementById('shoppingLoader');

        // Show loader
        if (loader) {
            loader.classList.remove('hidden');
        }

        // Create iframe to load buy-books 2.html
        const iframe = document.createElement('iframe');
        iframe.id = 'buyBooksIframe';
        iframe.src = 'buy-books 2.html';
        iframe.style.cssText = 'width: 100%; height: 100%; border: none; display: block; opacity: 0; transition: opacity 0.3s;';
        iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms allow-popups allow-modals');

        // Handle iframe load - will hide loader when page is ready
        iframe.onload = function () {
            console.log('Iframe loaded, waiting for page ready signal...');
        };

        // Add iframe to container
        buyContainer.appendChild(iframe);

        // Listen for messages from iframe
        window.addEventListener('message', function (event) {
            const loader = document.getElementById('shoppingLoader');
            const iframe = document.getElementById('buyBooksIframe');

            if (event.data === 'pageReady') {
                // Page fully loaded - hide loader and show content
                console.log('Page ready signal received, hiding loader');
                if (loader) {
                    loader.classList.add('hidden');
                }
                if (iframe) {
                    iframe.style.opacity = '1';
                }
            } else if (event.data === 'closeBuyBooks') {
                closeBuyBooksModal();
            } else if (event.data && event.data.action === 'openSellModal') {
                // Close buy books modal first
                closeBuyBooksModal();
                // Wait a bit for modal to close, then open sell modal
                setTimeout(() => {
                    if (typeof renderSellForm === 'function' && typeof ModalManager !== 'undefined') {
                        renderSellForm('Book');
                        ModalManager.open('sellBookModal');
                    }
                }, 300);
            }
        });

        // Iframe load handler
        iframe.onload = function () {
            try {
                console.log('Buy Books iframe loaded successfully');
            } catch (err) {
                console.log('Cross-origin iframe - using postMessage for communication');
            }
        };

        iframe.onerror = function () {
            buyContainer.innerHTML = `
                <div class="flex flex-col items-center justify-center min-h-screen p-8">
                    <svg class="w-16 h-16 text-red-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p class="text-red-600 text-lg font-semibold mb-2">Failed to load Buy Books page</p>
                    <p class="text-gray-600 mb-4">File not found: buy-books 2.html</p>
                    <button onclick="document.getElementById('buyBooksModal').classList.remove('active'); document.body.style.overflow = '';" class="bg-black text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition">Close</button>
                </div>
            `;
        };
    }

    // Expose close function globally
    window.closeBuyBooksModal = closeBuyBooksModal;
})();

// === Block 16 ===
(function initThinklyAiLoader() {
    const THINKLY_AI_SRC = './ThinklyAI.js';
    let thinklyAiLoaded = false;
    let thinklyAiPromise = null;
    let replayingClick = false;

    function loadThinklyAiScript() {
        if (thinklyAiLoaded) return Promise.resolve();
        if (thinklyAiPromise) return thinklyAiPromise;

        thinklyAiPromise = new Promise((resolve, reject) => {
            const existing = document.querySelector('script[data-thinkly-ai="true"]');
            if (existing) {
                existing.addEventListener('load', () => {
                    thinklyAiLoaded = true;
                    resolve();
                }, { once: true });
                existing.addEventListener('error', () => reject(new Error('ThinklyAI.js failed to load')), { once: true });
                return;
            }

            const script = document.createElement('script');
            script.src = THINKLY_AI_SRC;
            script.defer = true;
            script.dataset.thinklyAi = 'true';
            script.onload = () => {
                thinklyAiLoaded = true;
                resolve();
            };
            script.onerror = () => reject(new Error(`Failed to load ${THINKLY_AI_SRC}`));
            document.head.appendChild(script);
        });

        return thinklyAiPromise;
    }

    function handleFirstBotInteraction(event) {
        const bot = event.target.closest('#emoBot');
        if (!bot || thinklyAiLoaded || replayingClick) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        loadThinklyAiScript()
            .then(() => {
                replayingClick = true;
                bot.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                replayingClick = false;
            })
            .catch((error) => {
                replayingClick = false;
                console.error(error);
            });
    }

    document.addEventListener('click', handleFirstBotInteraction, true);
    document.addEventListener('touchstart', handleFirstBotInteraction, true);

    const bootPreloadObserver = () => {
        const thinklyHero = document.getElementById('thinkly-ai-hero');
        if (!thinklyHero || !('IntersectionObserver' in window)) return;

        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                loadThinklyAiScript().catch((error) => console.error(error));
                observer.disconnect();
            }
        }, { rootMargin: '250px 0px' });

        observer.observe(thinklyHero);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootPreloadObserver, { once: true });
    } else {
        bootPreloadObserver();
    }
})();

// === Block 17 ===
(function initThinklyPremiumUiFixes() {
    const menuConfigs = [
        { plusId: 'plusBtn', menuId: 'premiumMenu' },
        { plusId: 'expandedPlusBtn', menuId: 'expandedPremiumMenu' }
    ];

    const sendConfigs = [
        { inputId: 'searchInput', wrapId: 'sendBtnWrap', buttonId: 'sendBtn', trackId: 'chipTrack' },
        { inputId: 'expandedSearchInput', wrapId: 'expandedSendBtnWrap', buttonId: 'expandedSendButton', trackId: 'expandedChipTrack' }
    ];

    let documentMenuCloserWired = false;

    function getMenuParts(config) {
        return {
            plusBtn: document.getElementById(config.plusId),
            premiumMenu: document.getElementById(config.menuId)
        };
    }

    function hidePremiumMenu(config) {
        const { plusBtn, premiumMenu } = getMenuParts(config);
        plusBtn?.classList.remove('active');
        premiumMenu?.classList.remove('visible');
    }

    function hideAllPremiumMenus() {
        menuConfigs.forEach(hidePremiumMenu);
    }

    function syncSendState(config) {
        const input = document.getElementById(config.inputId);
        const wrap = document.getElementById(config.wrapId);
        const button = document.getElementById(config.buttonId);

        if (!input || !wrap || !button) return;

        const attachmentState = window.__thinklyAttachmentState || null;
        const isProcessing = isThinklyAttachmentProcessing(attachmentState);
        const isActive = canSendThinklyMessage(input.value, attachmentState);

        wrap.classList.toggle('active', isActive);
        wrap.classList.toggle('processing', isProcessing);
        button.classList.toggle('disabled', !isActive);
        button.disabled = !isActive;
    }

    function syncAllSendStates() {
        sendConfigs.forEach(syncSendState);
    }

    function syncSidebarLayering() {
        const hero = document.getElementById('thinkly-ai-hero');
        const sidebar = document.getElementById('thinklySidebar');
        const overlay = document.getElementById('thinklySidebarOverlay');

        if (!hero || !sidebar || !overlay) return;

        const sidebarTransform = (sidebar.style.transform || '').replace(/\s+/g, '');
        const isOpen =
            overlay.classList.contains('visible') ||
            sidebar.classList.contains('visible') ||
            sidebarTransform === 'translateX(0px)' ||
            sidebarTransform === 'translateX(0)';

        hero.classList.toggle('thinkly-sidebar-open', isOpen);

        if (isOpen) {
            hideAllPremiumMenus();
        }
    }

    function wirePremiumMenu(config) {
        const { plusBtn, premiumMenu } = getMenuParts(config);
        if (!plusBtn || !premiumMenu || plusBtn.dataset.premiumMenuWired === 'true') return;

        plusBtn.dataset.premiumMenuWired = 'true';
        plusBtn.addEventListener('click', (event) => {
            const hero = document.getElementById('thinkly-ai-hero');
            if (hero?.classList.contains('thinkly-sidebar-open')) return;

            event.preventDefault();
            event.stopPropagation();

            const willOpen = !premiumMenu.classList.contains('visible');
            hideAllPremiumMenus();

            if (willOpen) {
                plusBtn.classList.add('active');
                premiumMenu.classList.add('visible');
            }
        });
    }

    function wireSendState(config) {
        const input = document.getElementById(config.inputId);
        if (!input || input.dataset.sendStateWired === 'true') return;

        input.dataset.sendStateWired = 'true';

        const sync = () => syncSendState(config);
        input.addEventListener('input', sync);
        input.addEventListener('change', sync);
        window.addEventListener('pageshow', sync, { once: true });
        requestAnimationFrame(sync);
        setTimeout(sync, 0);
    }

    function wireDocumentMenuCloser() {
        if (documentMenuCloserWired) return;
        documentMenuCloserWired = true;

        document.addEventListener('click', (event) => {
            menuConfigs.forEach((config) => {
                const { plusBtn, premiumMenu } = getMenuParts(config);
                if (!plusBtn || !premiumMenu) return;
                if (!plusBtn.contains(event.target) && !premiumMenu.contains(event.target)) {
                    hidePremiumMenu(config);
                }
            });
        });
    }

    window.activeFeature = window.activeFeature || null;
    window.__thinklySyncSendStates = syncAllSendStates;
    window.__thinklyAttachmentState = window.__thinklyAttachmentState || null;

    const THINKLY_FILE_ACCEPT = 'image/*,.pdf,.txt,.md,.csv,.json,.doc,.docx,.rtf,.odt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,text/csv,application/json';
    const THINKLY_IMAGE_ACCEPT = 'image/*';
    const THINKLY_PLACEHOLDERS = {
        inline: 'Ask Thinkly anything about your studies…',
        expanded: 'Ask Anything...'
    };
    const THINKLY_MAX_IMAGE_BYTES = 6 * 1024 * 1024;
    const THINKLY_MAX_IMAGE_DIMENSION = 2048;
    const THINKLY_PREVIEW_MAX_DIMENSION = 320;
    let thinklyAttachmentTaskId = 0;

    function escapeThinklyText(text = '') {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatThinklyFileSize(bytes = 0) {
        const size = Number(bytes) || 0;
        if (size <= 0) return '0 KB';
        if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
        return `${(size / (1024 * 1024)).toFixed(size >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
    }

    function truncateThinklyFilename(name = '', limit = 18) {
        const safeName = String(name || '').trim();
        if (!safeName || safeName.length <= limit) return safeName;
        return `${safeName.slice(0, Math.max(0, limit - 3)).trimEnd()}...`;
    }

    function renameThinklyFileExtension(name = '', extension = 'jpg') {
        const baseName = String(name || 'upload').replace(/\.[^.]+$/, '');
        return `${baseName}.${extension}`;
    }

    function inferThinklyAttachmentKind(fileName = '', mimeType = '') {
        const lowerName = String(fileName || '').toLowerCase();
        if (/pdf/.test(mimeType) || lowerName.endsWith('.pdf')) return 'PDF';
        if (/word|document/.test(mimeType) || /\.(doc|docx|odt|rtf)$/i.test(lowerName)) return 'DOC';
        if (/csv|excel|sheet/.test(mimeType) || /\.(csv|xls|xlsx)$/i.test(lowerName)) return 'DATA';
        if (/markdown|text|json/.test(mimeType) || /\.(txt|md|json)$/i.test(lowerName)) return 'TEXT';
        if (/image\//.test(mimeType)) return 'IMG';
        return 'FILE';
    }

    function isThinklyAttachmentProcessing(attachmentState = window.__thinklyAttachmentState) {
        return Boolean(attachmentState && attachmentState.processing);
    }

    function isThinklyAttachmentReady(attachmentState = window.__thinklyAttachmentState) {
        return Boolean(attachmentState && !attachmentState.processing && (attachmentState.context || attachmentState.dataUrl));
    }

    function canSendThinklyMessage(inputValue = '', attachmentState = window.__thinklyAttachmentState) {
        if (String(inputValue || '').trim().length > 0) return true;
        return isThinklyAttachmentReady(attachmentState);
    }

    function cleanupThinklyPreviewUrls(previousState, nextState = null) {
        if (!previousState) return;

        const nextUrls = new Set([
            nextState?.previewUrl,
            nextState?.previewObjectUrl
        ].filter(Boolean));

        [previousState.previewUrl, previousState.previewObjectUrl].forEach((url) => {
            if (url && /^blob:/.test(url) && !nextUrls.has(url)) {
                try {
                    URL.revokeObjectURL(url);
                } catch (error) {
                    console.warn('Thinkly preview cleanup failed:', error);
                }
            }
        });
    }

    function createThinklyAttachmentState(file, featureName, svgPath) {
        const isImage = /^image\//.test(file.type || '');
        const previewObjectUrl = isImage ? URL.createObjectURL(file) : '';
        return {
            id: `thinkly_attachment_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            name: featureName,
            svgPath,
            fileName: file.name,
            originalFileName: file.name,
            mimeType: file.type || '',
            previewType: isImage ? 'image' : 'file',
            previewUrl: previewObjectUrl,
            previewObjectUrl,
            fileKind: inferThinklyAttachmentKind(file.name, file.type || ''),
            sizeBytes: file.size || 0,
            sizeLabel: formatThinklyFileSize(file.size || 0),
            context: '',
            dataUrl: '',
            mode: 'file-context',
            defaultPrompt: '',
            processing: true,
            processingLabel: 'Processing...'
        };
    }

    function canvasToBlob(canvas, type, quality) {
        return new Promise((resolve) => {
            canvas.toBlob((blob) => resolve(blob), type, quality);
        });
    }

    function loadThinklyImage(file) {
        return new Promise((resolve, reject) => {
            const objectUrl = URL.createObjectURL(file);
            const image = new Image();
            image.onload = () => resolve({ image, objectUrl });
            image.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                reject(new Error('Unable to load image'));
            };
            image.src = objectUrl;
        });
    }

    function getScaledThinklySize(width, height, maxDimension) {
        const largestDimension = Math.max(width, height);
        if (largestDimension <= maxDimension) {
            return { width, height };
        }

        const scale = maxDimension / largestDimension;
        return {
            width: Math.max(1, Math.round(width * scale)),
            height: Math.max(1, Math.round(height * scale))
        };
    }

    async function prepareThinklyImageAsset(file) {
        const { image, objectUrl } = await loadThinklyImage(file);
        try {
            const previewSize = getScaledThinklySize(image.naturalWidth, image.naturalHeight, THINKLY_PREVIEW_MAX_DIMENSION);
            const previewCanvas = document.createElement('canvas');
            previewCanvas.width = previewSize.width;
            previewCanvas.height = previewSize.height;
            previewCanvas.getContext('2d').drawImage(image, 0, 0, previewSize.width, previewSize.height);
            const previewUrl = previewCanvas.toDataURL('image/jpeg', 0.72);

            const needsCompression = file.size > THINKLY_MAX_IMAGE_BYTES
                || image.naturalWidth > THINKLY_MAX_IMAGE_DIMENSION
                || image.naturalHeight > THINKLY_MAX_IMAGE_DIMENSION;

            if (!needsCompression) {
                return {
                    file,
                    previewUrl,
                    width: image.naturalWidth,
                    height: image.naturalHeight,
                    compressed: false
                };
            }

            const outputSize = getScaledThinklySize(image.naturalWidth, image.naturalHeight, THINKLY_MAX_IMAGE_DIMENSION);
            const outputCanvas = document.createElement('canvas');
            outputCanvas.width = outputSize.width;
            outputCanvas.height = outputSize.height;
            outputCanvas.getContext('2d').drawImage(image, 0, 0, outputSize.width, outputSize.height);

            let outputType = /png/i.test(file.type) ? 'image/webp' : (file.type || 'image/jpeg');
            if (!/image\/(jpeg|jpg|png|webp)/i.test(outputType)) {
                outputType = 'image/jpeg';
            }

            let quality = /image\/(jpeg|jpg|webp)/i.test(outputType) ? 0.86 : undefined;
            let compressedBlob = await canvasToBlob(outputCanvas, outputType, quality);

            if (!compressedBlob && outputType !== 'image/jpeg') {
                outputType = 'image/jpeg';
                quality = 0.84;
                compressedBlob = await canvasToBlob(outputCanvas, outputType, quality);
            }

            while (compressedBlob && compressedBlob.size > THINKLY_MAX_IMAGE_BYTES && typeof quality === 'number' && quality > 0.68) {
                quality = Number((quality - 0.08).toFixed(2));
                compressedBlob = await canvasToBlob(outputCanvas, outputType, quality);
            }

            if (!compressedBlob) {
                throw new Error('Unable to compress image');
            }

            const extension = outputType.includes('webp') ? 'webp' : outputType.includes('png') ? 'png' : 'jpg';
            const compressedFile = new File(
                [compressedBlob],
                renameThinklyFileExtension(file.name, extension),
                { type: outputType, lastModified: Date.now() }
            );

            return {
                file: compressedFile,
                previewUrl,
                width: outputSize.width,
                height: outputSize.height,
                compressed: true
            };
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    }

    function buildThinklyFileIconSvg(attachment) {
        const kind = inferThinklyAttachmentKind(attachment?.fileName, attachment?.mimeType);
        if (kind === 'PDF') {
            return `
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"></path>
                    <path d="M14 2v5h5"></path>
                    <path d="M8 15h2.5"></path>
                    <path d="M8 18h5"></path>
                </svg>
            `;
        }

        return `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"></path>
                <path d="M14 2v5h5"></path>
                <path d="M9 13h6"></path>
                <path d="M9 17h6"></path>
            </svg>
        `;
    }

    function buildThinklyAttachmentCardMarkup(attachment, options = {}) {
        if (!attachment) return '';

        const isComposer = Boolean(options.isComposer);
        const isMessage = Boolean(options.isMessage);
        const isProcessing = Boolean(attachment.processing);
        const safeName = escapeThinklyText(attachment.fileName || attachment.originalFileName || attachment.name || 'Attachment');
        const displayName = escapeThinklyText(attachment.displayName || truncateThinklyFilename(attachment.fileName || attachment.originalFileName || attachment.name || 'Attachment'));
        const sizeLabel = escapeThinklyText(attachment.sizeLabel || '');
        const statusLabel = isProcessing
            ? escapeThinklyText(attachment.processingLabel || 'Processing...')
            : escapeThinklyText(attachment.previewType === 'image' ? 'Image ready' : attachment.fileKind || 'File ready');
        const mediaMarkup = attachment.previewType === 'image' && attachment.previewUrl
            ? `<div class="thinkly-attachment-thumb"><img src="${attachment.previewUrl}" alt="${safeName}" loading="lazy"></div>`
            : `<div class="thinkly-file-icon" aria-hidden="true">${buildThinklyFileIconSvg(attachment)}<span>${escapeThinklyText(attachment.fileKind || inferThinklyAttachmentKind(attachment.fileName, attachment.mimeType))}</span></div>`;

        return `
            <div class="thinkly-attachment-card${isComposer ? ' is-composer' : ''}${isMessage ? ' is-message' : ''}${isProcessing ? ' is-processing' : ''}" data-attachment-id="${escapeThinklyText(attachment.id || '')}" title="${safeName}">
                ${mediaMarkup}
                <div class="thinkly-attachment-copy">
                    <div class="thinkly-attachment-name-row">
                        <div class="thinkly-attachment-name">${displayName}</div>
                    </div>
                    <div class="thinkly-attachment-meta-row">
                        ${sizeLabel ? `<span class="thinkly-attachment-size">${sizeLabel}</span>` : ''}
                        <span class="thinkly-attachment-status">${statusLabel}</span>
                    </div>
                    ${isProcessing ? '<div class="thinkly-attachment-progress" aria-hidden="true"><span></span></div>' : ''}
                </div>
            </div>
        `;
    }

    function buildThinklyComposerMarkup(state) {
        if (!state) return '';

        if (!state.fileName && state.mode === 'feature') {
            const chipLabel = escapeThinklyText(state.name || 'Feature');
            return `
                <div class="thinkly-premium-chip">
                    ${state.svgPath || ''}
                    ${chipLabel}
                    <button type="button" class="thinkly-chip-close" aria-label="Remove ${chipLabel}" onclick="removeFeature(event)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
            `;
        }

        return `
            <div class="thinkly-composer-preview" data-attachment-id="${escapeThinklyText(state.id || '')}">
                ${buildThinklyAttachmentCardMarkup(state, { isComposer: true })}
                <button type="button" class="thinkly-attachment-remove" aria-label="Remove attachment" onclick="removeFeature(event)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        `;
    }

    function buildThinklyUserMessageMarkup(message) {
        if (!message) return '';

        const parts = [];
        if (message.attachment) {
            parts.push(buildThinklyAttachmentCardMarkup(message.attachment, { isMessage: true }));
        }

        if (message.text && !message.autoGeneratedText) {
            parts.push(`<div class="thinkly-user-text">${escapeThinklyText(message.text).replace(/\n/g, '<br>')}</div>`);
        }

        if (!parts.length && message.text) {
            parts.push(`<div class="thinkly-user-text">${escapeThinklyText(message.text).replace(/\n/g, '<br>')}</div>`);
        }

        return parts.join('');
    }

    window.__thinklyMessageRenderer = {
        buildAttachmentCardMarkup: buildThinklyAttachmentCardMarkup,
        buildComposerMarkup: buildThinklyComposerMarkup,
        buildUserMessageMarkup: buildThinklyUserMessageMarkup,
        escapeText: escapeThinklyText,
        formatFileSize: formatThinklyFileSize,
        truncateFilename: truncateThinklyFilename
    };

    function showThinklyToast(message, isError = false) {
        if (typeof window.showToast === 'function') {
            window.showToast(message, isError);
            return;
        }

        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = `position:fixed;left:50%;bottom:88px;transform:translateX(-50%);padding:10px 18px;border-radius:999px;background:${isError ? '#991b1b' : '#111827'};color:#fff;font-size:13px;z-index:2147483647;box-shadow:0 12px 30px rgba(15,23,42,.18);`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2600);
    }

    function hardenThinklyInput(input) {
        if (!input || input.dataset.thinklyHardened === 'true') return;

        input.dataset.thinklyHardened = 'true';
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

        const suppressCredentials = () => {
            try {
                navigator.credentials?.preventSilentAccess?.();
            } catch (error) {
                console.warn('Credential suppression failed:', error);
            }
        };

        input.addEventListener('focus', suppressCredentials, { passive: true });
        input.addEventListener('pointerdown', suppressCredentials, { passive: true });
    }

    function loadExternalScript(scriptId, src, isReady) {
        if (typeof isReady === 'function' && isReady()) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {
            const existing = document.getElementById(scriptId);
            if (existing) {
                existing.addEventListener('load', resolve, { once: true });
                existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
                return;
            }

            const script = document.createElement('script');
            script.id = scriptId;
            script.src = src;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Failed to load ${src}`));
            document.head.appendChild(script);
        });
    }

    async function ensurePdfJs() {
        await loadExternalScript(
            'thinkly-pdfjs',
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js',
            () => Boolean(window.pdfjsLib)
        );
        if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
        }
    }

    async function ensureMammoth() {
        await loadExternalScript(
            'thinkly-mammoth',
            'https://unpkg.com/mammoth@1.8.0/mammoth.browser.min.js',
            () => Boolean(window.mammoth)
        );
    }

    function fileToDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error || new Error('Unable to read file'));
            reader.readAsDataURL(file);
        });
    }

    function compressExtractedText(rawText) {
        const cleaned = String(rawText || '')
            .replace(/\u0000/g, ' ')
            .replace(/\r/g, '\n')
            .replace(/[ \t]+/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();

        if (!cleaned) return '';

        const uniqueLines = [];
        const seen = new Set();

        cleaned.split('\n').forEach((line) => {
            const normalized = line.trim();
            if (!normalized) return;
            if (normalized.length < 3) return;
            if (/^[\d\W]+$/.test(normalized)) return;

            const dedupeKey = normalized.toLowerCase();
            if (seen.has(dedupeKey)) return;
            seen.add(dedupeKey);
            uniqueLines.push(normalized);
        });

        return uniqueLines.join('\n').slice(0, 7000).trim();
    }

    async function extractPdfText(file) {
        await ensurePdfJs();
        const buffer = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
        const pages = Math.min(pdf.numPages, 8);
        const chunks = [];

        for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();
            const pageText = content.items.map((item) => item.str).join(' ');
            if (pageText.trim()) chunks.push(pageText.trim());
        }

        return compressExtractedText(chunks.join('\n'));
    }

    async function extractDocxText(file) {
        await ensureMammoth();
        const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        return compressExtractedText(result.value);
    }

    async function extractStructuredFileContext(file, featureName) {
        const lowerName = (file.name || '').toLowerCase();
        const mimeType = file.type || '';
        const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
        const isDocx = mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || lowerName.endsWith('.docx');
        const isTextLike = /^text\//.test(mimeType) || /\.(txt|md|csv|json|rtf|odt)$/i.test(lowerName);
        const isImage = /^image\//.test(mimeType);

        const payload = {
            name: featureName,
            fileName: file.name,
            svgPath: '',
            mode: 'file-context',
            context: '',
            defaultPrompt: featureName === 'Upload Image'
                ? `Use the uploaded image "${file.name}" as context and answer clearly.`
                : `Use the uploaded file "${file.name}" as context and answer clearly.`
        };

        if (isImage) {
            payload.mode = featureName === 'Analyze Image' ? 'analyze-image' : 'image-upload';
            payload.defaultPrompt = featureName === 'Analyze Image'
                ? `Analyze the image "${file.name}" and explain the important details clearly.`
                : `Use the uploaded image "${file.name}" as visual context and answer clearly.`;
            payload.dataUrl = await fileToDataUrl(file);
            return payload;
        }

        if (isPdf) {
            payload.context = await extractPdfText(file);
        } else if (isDocx) {
            payload.context = await extractDocxText(file);
        } else if (isTextLike) {
            payload.context = compressExtractedText(await file.text());
        } else {
            payload.context = '';
        }

        return payload;
    }

    function renderFeatureChip(state) {
        const composerMarkup = window.__thinklyMessageRenderer?.buildComposerMarkup
            ? window.__thinklyMessageRenderer.buildComposerMarkup(state)
            : '';

        ['chipTrack', 'expandedChipTrack'].forEach((trackId) => {
            const chipTrack = document.getElementById(trackId);
            if (!chipTrack) return;
            chipTrack.innerHTML = composerMarkup;
        });
    }

    function resetFeatureUi() {
        ['chipTrack', 'expandedChipTrack'].forEach((trackId) => {
            const chipTrack = document.getElementById(trackId);
            if (chipTrack) chipTrack.innerHTML = '';
        });

        const inlineInput = document.getElementById('searchInput');
        const expandedInput = document.getElementById('expandedSearchInput');
        if (inlineInput) inlineInput.placeholder = THINKLY_PLACEHOLDERS.inline;
        if (expandedInput) expandedInput.placeholder = THINKLY_PLACEHOLDERS.expanded;
    }

    function setAttachmentState(state) {
        const nextState = state ? { ...state } : null;
        const previousState = window.__thinklyAttachmentState || null;

        cleanupThinklyPreviewUrls(previousState, nextState);

        window.__thinklyAttachmentState = nextState;
        window.activeFeature = nextState?.name || null;
        window.expandedImageGenerationMode = Boolean(nextState && nextState.name === 'Generate Image');

        if (nextState) {
            renderFeatureChip(nextState);
        } else {
            resetFeatureUi();
        }

        syncAllSendStates();
    }

    function patchAttachmentState(patch) {
        const currentState = window.__thinklyAttachmentState;
        if (!currentState) return;
        setAttachmentState({ ...currentState, ...patch });
    }

    function getPreferredFileInput() {
        const expandedView = document.getElementById('expandedView');
        const useExpanded = expandedView && expandedView.classList.contains('visible');
        return document.getElementById(useExpanded ? 'expandedHiddenFileInput' : 'hiddenFileInput')
            || document.getElementById('hiddenFileInput');
    }

    async function handlePickedFeatureFile(file, featureName, svgPath) {
        if (!file) return;

        const taskId = ++thinklyAttachmentTaskId;
        const pendingState = createThinklyAttachmentState(file, featureName, svgPath);
        setAttachmentState(pendingState);

        try {
            let workingFile = file;
            let preparedPreviewUrl = pendingState.previewUrl;
            const isImage = /^image\//.test(file.type || '');

            if (isImage) {
                patchAttachmentState({ processingLabel: 'Preparing image...' });
                const preparedImage = await prepareThinklyImageAsset(file);
                if (taskId !== thinklyAttachmentTaskId) return;

                workingFile = preparedImage.file;
                preparedPreviewUrl = preparedImage.previewUrl || preparedPreviewUrl;
                patchAttachmentState({
                    previewUrl: preparedPreviewUrl,
                    previewObjectUrl: '',
                    sizeBytes: workingFile.size || file.size,
                    sizeLabel: formatThinklyFileSize(workingFile.size || file.size),
                    processingLabel: 'Preparing image...'
                });
            } else {
                patchAttachmentState({ processingLabel: 'Processing file...' });
            }

            const extracted = await extractStructuredFileContext(workingFile, featureName);
            if (taskId !== thinklyAttachmentTaskId) return;

            extracted.id = pendingState.id;
            extracted.svgPath = svgPath;
            extracted.fileName = file.name;
            extracted.originalFileName = file.name;
            extracted.mimeType = workingFile.type || file.type || '';
            extracted.previewType = pendingState.previewType;
            extracted.previewUrl = preparedPreviewUrl;
            extracted.previewObjectUrl = '';
            extracted.fileKind = pendingState.fileKind;
            extracted.sizeBytes = workingFile.size || file.size || 0;
            extracted.sizeLabel = formatThinklyFileSize(workingFile.size || file.size || 0);
            extracted.processing = false;
            extracted.processingLabel = '';

            if (featureName === 'Analyze Image') {
                extracted.defaultPrompt = `Analyze the image "${file.name}" and explain the important details clearly.`;
            } else if (featureName === 'Upload Image') {
                extracted.defaultPrompt = `Use the uploaded image "${file.name}" as context and answer clearly.`;
            } else {
                extracted.defaultPrompt = `Use the uploaded file "${file.name}" as context and answer clearly.`;
            }

            setAttachmentState(extracted);
            showThinklyToast(isImage ? (featureName === 'Analyze Image' ? 'Image ready to analyze' : 'Image ready to send') : 'File ready to send');
        } catch (error) {
            if (taskId !== thinklyAttachmentTaskId) return;
            console.error('Thinkly file extraction failed:', error);
            setAttachmentState(null);
            showThinklyToast('Could not prepare that file. Try another one.', true);
        }
    }

    function wireHiddenFileInput(inputId) {
        const input = document.getElementById(inputId);
        if (!input || input.dataset.thinklyUploadWired === 'true') return;

        input.dataset.thinklyUploadWired = 'true';
        input.addEventListener('change', async function (event) {
            const file = event.target.files && event.target.files[0];
            const featureName = event.target.dataset.featureName || '';
            const svgPath = event.target.dataset.featureSvg || '';

            if (!file || !featureName) {
                event.target.value = '';
                return;
            }

            await handlePickedFeatureFile(file, featureName, svgPath);
            event.target.value = '';
        });
    }

    function openPickerForFeature(name, svgPath) {
        const fileInput = getPreferredFileInput();
        if (!fileInput) return;

        fileInput.accept = name === 'Upload File' ? THINKLY_FILE_ACCEPT : THINKLY_IMAGE_ACCEPT;
        fileInput.dataset.featureName = name;
        fileInput.dataset.featureSvg = svgPath;
        fileInput.value = '';
        fileInput.click();
    }

    window.__thinklyAttachmentRuntime = {
        getPendingAttachment() {
            return window.__thinklyAttachmentState || null;
        },
        clearAfterSend() {
            thinklyAttachmentTaskId += 1;
            setAttachmentState(null);
        },
        getUserFacingMessage(userMessage, attachment) {
            if (!attachment || userMessage) return userMessage;
            if (attachment.mode === 'analyze-image') {
                return `Analyze ${attachment.fileName || 'this image'}`;
            }
            if (attachment.mode === 'image-upload') {
                return `Use ${attachment.fileName || 'this image'} as visual context`;
            }
            return `Use ${attachment.fileName || 'the uploaded file'} as context`;
        },
        async buildRequestPayload(userMessage, attachment) {
            if (!attachment) {
                return {
                    prompt: userMessage,
                    options: {
                        model: window.THINKLY_DEFAULT_TEXT_MODEL
                    }
                };
            }

            if ((attachment.mode === 'analyze-image' || attachment.mode === 'image-upload') && attachment.dataUrl) {
                const isAnalyzeMode = attachment.mode === 'analyze-image';
                return {
                    prompt: userMessage,
                    options: {
                        model: window.THINKLY_VISION_MODEL,
                        skipCompression: true,
                        messages: [
                            {
                                role: 'system',
                                content: isAnalyzeMode
                                    ? 'You are Thinkly AI. Analyze the image carefully and answer clearly in concise English or Hinglish.'
                                    : 'You are Thinkly AI. Use the uploaded image as visual context and answer the user clearly in concise English or Hinglish.'
                            },
                            {
                                role: 'user',
                                content: [
                                    { type: 'text', text: userMessage || attachment.defaultPrompt },
                                    { type: 'image_url', image_url: { url: attachment.dataUrl } }
                                ]
                            }
                        ]
                    }
                };
            }

            const structuredContext = attachment.context
                ? `Attached file: ${attachment.fileName}\n\nRelevant extracted content:\n${attachment.context}`
                : `Attached file: ${attachment.fileName}\n\nNo extractable text was found. Use the file name and user request only.`;

            return {
                prompt: `${userMessage || attachment.defaultPrompt}\n\n${structuredContext}`,
                options: {
                    model: window.THINKLY_DEFAULT_TEXT_MODEL,
                    maxWords: 700
                }
            };
        }
    };

    window.selectFeature = function (name, svgPath, isExpanded = false) {
        const plusId = isExpanded ? 'expandedPlusBtn' : 'plusBtn';
        const menuId = isExpanded ? 'expandedPremiumMenu' : 'premiumMenu';
        const inputId = isExpanded ? 'expandedSearchInput' : 'searchInput';
        const inputField = document.getElementById(inputId);

        document.getElementById(plusId)?.classList.remove('active');
        document.getElementById(menuId)?.classList.remove('visible');

        if (name === 'AI Exam Pattern Analyzer') {
            if (typeof window.openThinklyExamAnalyzerSheet === 'function') {
                window.openThinklyExamAnalyzerSheet();
            } else {
                window.location.href = 'aiexampatternanalyzer.html';
            }
            return;
        }

        if (name === 'Upload File' || name === 'Upload Image' || name === 'Analyze Image') {
            openPickerForFeature(name, svgPath);
            inputField?.focus({ preventScroll: true });
            return;
        }

        thinklyAttachmentTaskId += 1;
        setAttachmentState({
            name,
            svgPath,
            fileName: '',
            mode: 'feature',
            context: '',
            defaultPrompt: ''
        });

        inputField?.focus({ preventScroll: true });
    };

    window.removeFeature = function (event) {
        event?.preventDefault();
        event?.stopPropagation();
        thinklyAttachmentTaskId += 1;
        setAttachmentState(null);
    };

    function boot() {
        menuConfigs.forEach(wirePremiumMenu);
        sendConfigs.forEach(wireSendState);
        wireHiddenFileInput('hiddenFileInput');
        wireHiddenFileInput('expandedHiddenFileInput');
        hardenThinklyInput(document.getElementById('searchInput'));
        hardenThinklyInput(document.getElementById('expandedSearchInput'));
        wireDocumentMenuCloser();
        syncSidebarLayering();
        syncAllSendStates();

        const sidebar = document.getElementById('thinklySidebar');
        const overlay = document.getElementById('thinklySidebarOverlay');

        if (sidebar && !sidebar.dataset.layerObserverWired) {
            sidebar.dataset.layerObserverWired = 'true';
            new MutationObserver(syncSidebarLayering).observe(sidebar, {
                attributes: true,
                attributeFilter: ['style', 'class']
            });
        }

        if (overlay && !overlay.dataset.layerObserverWired) {
            overlay.dataset.layerObserverWired = 'true';
            new MutationObserver(syncSidebarLayering).observe(overlay, {
                attributes: true,
                attributeFilter: ['style', 'class']
            });
        }

        sendConfigs.forEach((config) => {
            const track = document.getElementById(config.trackId);
            if (track && !track.dataset.sendObserverWired) {
                track.dataset.sendObserverWired = 'true';
                new MutationObserver(syncAllSendStates).observe(track, {
                    childList: true
                });
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
})();

// === Block 18 ===
// Exit confirmation disabled - users can navigate freely
console.log('[Exit Confirmation] Disabled - no popups on exit');

// Keep modal hidden
const exitModal = document.getElementById('exitConfirmModal');
if (exitModal) {
    exitModal.classList.add('hidden');
    exitModal.classList.remove('flex');
}

// === Block 19 ===
(function () {
    const fm = document.getElementById("fullscreenModal");
    const fmTitle = document.getElementById("fmTitle");
    const fmContent = document.getElementById("fmContent");
    const fmClose = document.getElementById("fmClose");

    let savedScroll = 0;

    // 🔥 OPEN MODAL FUNCTION (Works for ALL buttons)
    window.openFM = function (title, content) {

        // Freeze scroll without jumping
        savedScroll = window.scrollY;
        document.body.style.position = "fixed";
        document.body.style.top = `-${savedScroll}px`;
        document.body.style.width = "100%";

        // Set content
        fmTitle.textContent = title;
        fmContent.innerHTML = content;

        fm.classList.remove("pointer-events-none");
        fm.classList.add("opacity-100");
    };

    // 🔥 CLOSE MODAL FUNCTION
    function closeFM() {
        fm.classList.add("pointer-events-none");
        fm.classList.remove("opacity-100");

        document.body.style.position = "";
        const y = document.body.style.top;
        document.body.style.top = "";
        window.scrollTo(0, parseInt(y || "0") * -1);
    }

    // Close button click
    fmClose.addEventListener("click", closeFM);

    // Close on ESC key
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && fm.classList.contains("opacity-100")) {
            closeFM();
        }
    });

    console.log('✅ Universal Fullscreen Modal System Ready!');
})();
