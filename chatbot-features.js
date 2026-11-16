// === Block 11 ===
        // --- GLOBAL VARIABLES FOR CHATBOT FEATURES ---
        let isVoiceActive = false;
        window.THINKLY_DEFAULT_TEXT_MODEL = window.THINKLY_DEFAULT_TEXT_MODEL || 'llama-3.1-8b-instant';
        window.THINKLY_VISION_MODEL = window.THINKLY_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';

        const THINKLY_DEFAULT_TTS_LANG = 'hi-IN';

        let userSettings = JSON.parse(localStorage.getItem('nex_user_settings')) || {
            voice: '',
            speed: 1.0,
            pitch: 1.0,
            model: window.THINKLY_DEFAULT_TEXT_MODEL,
            memory: true
        };
        userSettings = {
            ...userSettings,
            model: window.THINKLY_DEFAULT_TEXT_MODEL,
            voice: userSettings.voice || ''
        };
        window.userSettings = userSettings;
        // --- HISTORY MANAGEMENT (NEW) --- is now in the main script block

        // --- SMART TOKEN COMPRESSION ---
        function compressText(str, maxWords = 60) {
            return String(str || '').split(/\s+/).slice(0, maxWords).join(" ").trim();
        }

        // --- API CALL FUNCTION (The Brain) ---
        function getPreferredThinklyVoice() {
            const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
            const voiceMatchers = [
                /google.*(hindi|hi-in|india|female|mahila|woman|india english)/i,
                /(hindi|hi-in|india).*google/i,
                /(female|woman).*(hindi|hi-in|india)/i,
                /(google|india|hindi|hi-in)/i
            ];

            for (const matcher of voiceMatchers) {
                const match = voices.find((voice) => matcher.test(`${voice.name} ${voice.lang}`));
                if (match) return match;
            }

            return voices.find((voice) => /hi-in|en-in/i.test(voice.lang)) || null;
        }

        function getThinklyDefaultVoiceName() {
            return getPreferredThinklyVoice()?.name || '';
        }

        async function fetchAIResponse(prompt, requestOptions = {}) {
            const requestModel = requestOptions.model || window.THINKLY_DEFAULT_TEXT_MODEL;
            const requestMessages = Array.isArray(requestOptions.messages) ? requestOptions.messages : null;
            const skipCompression = Boolean(requestOptions.skipCompression || requestMessages);
            const compressedPrompt = skipCompression ? String(prompt || '').trim() : compressText(prompt, requestOptions.maxWords || 60);

            // Get last 3 USER messages only (not AI responses) for smart context
            const recentUserMessages = chatHistory
                .filter(msg => msg.type === 'user' && !msg.thinking && !msg.excludeFromAiContext)
                .slice(-3)
                .map(msg => compressText(msg.text.replace(/<[^>]*>/g, '')))
                .join('\n');

            let context = "    |";

            // --- ADVANCED EXPLANATION FORMATTER FOR THINKLY AI ---
            try {
                const explainTriggers = [
                    // English triggers
                    "explain", "explanation", "explain this", "why", "how", "steps", "guide", "process",
                    "instructions", "tutorial", "how does", "how to", "what is", "meaning", "define",
                    "clarify", "break down", "in detail", "explain in detail", "step by step",
                    "help me understand", "teach me", "show me steps", "full explanation",

                    // Hindi/Hinglish triggers
                    "samjhao", "samjha do", "samjhana", "samjhana hai", "samjha", "samjhaye",
                    "kaise", "kaise hota hai", "kaise kare", "kaise karti hai", "kaise karta hai",
                    "kyo", "kyu", "kyun", "kyu hota hai", "kyun hota hai", "kya hota hai",
                    "bataye", "batao", "mujhe batao", "detail me batao", "step by step batao",
                    "procedure", "tarika", "tariqa", "method", "kaam kaise", "process batao"
                ];

                const normalizedText = (prompt || "").toLowerCase();

                // Detect explanation-type prompts
                const shouldExplain = explainTriggers.some(keyword => {
                    const re = new RegExp("\\b" + keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
                    return re.test(normalizedText);
                });

                if (shouldExplain) {
                    const explanationInstruction = `
When explaining anything, always use:
1. Numbered points for main steps.
2. Bullet points (•) under each point.
3. **Bold important words** or concepts. always explain in hinglish
Keep the answer clean, short, and structured.`;

                    context = context + explanationInstruction;
                    console.log("✨ Explanation formatting applied.");
                }

            } catch (err) {
                console.warn("Explanation formatter error:", err);
            }

            const fullPrompt = recentUserMessages ? `${context}\n\nRecent messages:\n${recentUserMessages}\n\nCurrent: ${compressedPrompt}\nAI:` : `${context}\nUser: ${compressedPrompt}\nAI:`;
            try {
                const payload = requestMessages
                    ? { model: requestModel, messages: requestMessages }
                    : { message: fullPrompt, model: requestModel };
                const response = await fetch("/.netlify/functions/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) throw new Error("API Busy");

                const data = await response.json();
                const aiReply = (data.reply || '').trim();

                // If backend returns a simulated placeholder, treat as failure and trigger fallback
                if (/simulated response/i.test(aiReply)) {
                    throw new Error('Simulated response placeholder');
                }

                return aiReply || "I'm thinking, but I couldn't generate a response. Try again?";

            } catch (error) {
                console.error("AI Error:", error);

                if (requestMessages || requestModel !== window.THINKLY_DEFAULT_TEXT_MODEL) {
                    return "I couldn't process that image right now. Please try again in a moment.";
                }

                // Last-resort fallback: Pollinations text endpoint (token-free)
                try {
                    const fallbackRes = await fetch(`https://text.pollinations.ai/${encodeURIComponent(compressedPrompt)}`);
                    if (fallbackRes.ok) {
                        const fallbackText = (await fallbackRes.text() || '').trim();
                        if (fallbackText && !/simulated response/i.test(fallbackText)) {
                            return fallbackText;
                        }
                    }
                } catch (fallbackErr) {
                    console.error('AI fallback failed:', fallbackErr);
                }

                return "I'm currently overloaded with student queries! Please check your internet connection or try again in a few seconds.";
            }
        }

        // --- TEXT TO SPEECH ENGINE (ROCK-SOLID TOGGLE) ---
        let ttsUtterance = null;
        let ttsPlaying = false;
        let currentTTSIcon = null; // Track currently active icon

        function toggleTTS(text, iconElement) {
            if (!window.speechSynthesis) {
                console.warn('TTS not supported');
                return;
            }

            // If clicking the same icon that's playing, stop it
            if (ttsPlaying && currentTTSIcon === iconElement) {
                window.speechSynthesis.cancel();
                ttsPlaying = false;
                if (iconElement && iconElement.hasAttribute('data-lucide')) {
                    iconElement.setAttribute('data-lucide', 'volume-2');
                    lucide.createIcons();
                }
                currentTTSIcon = null;
                return;
            }

            // If a different message is playing, stop it and reset its icon
            if (ttsPlaying && currentTTSIcon && currentTTSIcon !== iconElement) {
                window.speechSynthesis.cancel();
                if (currentTTSIcon && currentTTSIcon.hasAttribute('data-lucide')) {
                    currentTTSIcon.setAttribute('data-lucide', 'volume-2');
                    lucide.createIcons();
                }
                ttsPlaying = false;
            }

            // Clean text and create utterance
            const cleanText = text.replace(/[*#_`]/g, '');
            ttsUtterance = new SpeechSynthesisUtterance(cleanText);
            ttsUtterance.lang = THINKLY_DEFAULT_TTS_LANG; // Hindi + English friendly
            ttsUtterance.rate = userSettings.speed || 1;
            ttsUtterance.pitch = userSettings.pitch || 1;

            // Get Indian voice if available
            const preferredVoice = getPreferredThinklyVoice();
            if (preferredVoice) ttsUtterance.voice = preferredVoice;

            // Handle end event
            ttsUtterance.onend = () => {
                ttsPlaying = false;
                if (currentTTSIcon && currentTTSIcon.hasAttribute('data-lucide')) {
                    currentTTSIcon.setAttribute('data-lucide', 'volume-2');
                    lucide.createIcons();
                }
                currentTTSIcon = null;
            };

            // Speak and update state
            window.speechSynthesis.speak(ttsUtterance);
            ttsPlaying = true;
            currentTTSIcon = iconElement;
            if (iconElement && iconElement.hasAttribute('data-lucide')) {
                iconElement.setAttribute('data-lucide', 'pause');
                lucide.createIcons();
            }
        }

        // Legacy speakText for compatibility
        function speakText(text) {
            toggleTTS(text, null);
        }

        // --- SIDEBAR TOGGLE (ai-sidebar removed - using thinklySidebar) ---

        // --- SETTINGS MODAL ---
        window.openAiSettings = function () {
            // Close thinklySidebar when opening settings
            const sidebar = document.getElementById('thinklySidebar');
            const overlay = document.getElementById('thinklySidebarOverlay');
            if (sidebar) sidebar.classList.add('-translate-x-full');
            if (overlay) overlay.classList.remove('visible');

            document.getElementById('ai-settings-modal').classList.remove('hidden');
            loadAiSettingsUI();
        }

        window.closeAiSettings = function () {
            document.getElementById('ai-settings-modal').classList.add('hidden');
        }

        // --- SIDEBAR SETTINGS (NEW) ---
        window.saveSidebarSettings = function () {
            const settings = {
                voice: document.getElementById('sidebar-voice-select').value,
                speed: parseFloat(document.getElementById('sidebar-speed-slider').value),
                pitch: parseFloat(document.getElementById('sidebar-pitch-slider').value),
                model: document.getElementById('sidebar-model-select').value,
                memory: true
            };

            document.getElementById('sidebar-speed-val').innerText = settings.speed.toFixed(1);
            document.getElementById('sidebar-pitch-val').innerText = settings.pitch.toFixed(1);

            localStorage.setItem('nex_user_settings', JSON.stringify(settings));
            window.userSettings = settings;
        }

        window.toggleSidebarSettings = function () {
            const content = document.getElementById('settingsContent');
            const chevron = document.getElementById('settingsChevron');
            const isOpen = content.style.maxHeight && content.style.maxHeight !== '0px';

            if (isOpen) {
                content.style.maxHeight = '0';
                chevron.style.transform = 'rotate(0deg)';
            } else {
                content.style.maxHeight = content.scrollHeight + 'px';
                chevron.style.transform = 'rotate(180deg)';
            }
        }

        function loadSidebarSettings() {
            const settings = window.userSettings;

            document.getElementById('sidebar-speed-slider').value = settings.speed;
            document.getElementById('sidebar-pitch-slider').value = settings.pitch;
            document.getElementById('sidebar-speed-val').innerText = settings.speed.toFixed(1);
            document.getElementById('sidebar-pitch-val').innerText = settings.pitch.toFixed(1);
            document.getElementById('sidebar-model-select').value = settings.model || 'pollinations-text';

            const voiceSelect = document.getElementById('sidebar-voice-select');
            voiceSelect.innerHTML = '';
            const voices = window.speechSynthesis.getVoices();
            const defaultVoice = getThinklyDefaultVoiceName() || settings.voice || voices[0]?.name;

            // Add default voice first
            if (defaultVoice) {
                const defaultOption = document.createElement('option');
                defaultOption.value = defaultVoice;
                const defVoice = voices.find(v => v.name === defaultVoice);
                defaultOption.textContent = defVoice ? `${defVoice.name} (${defVoice.lang}) - Default` : defaultVoice;
                voiceSelect.appendChild(defaultOption);
            }

            // Add other voices
            voices.forEach(voice => {
                if (voice.name !== defaultVoice) {
                    const option = document.createElement('option');
                    option.value = voice.name;
                    option.textContent = `${voice.name} (${voice.lang})`;
                    voiceSelect.appendChild(option);
                }
            });
            if (defaultVoice) voiceSelect.value = defaultVoice;

            // Refresh lucide icons
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        // --- SAVE/LOAD SETTINGS ---
        window.saveAiSettings = function () {
            const settings = {
                voice: document.getElementById('ai-voice-select').value,
                speed: parseFloat(document.getElementById('ai-speed-slider').value),
                pitch: parseFloat(document.getElementById('ai-pitch-slider').value),
                model: document.getElementById('ai-model-select').value,
                memory: document.getElementById('ai-memory-toggle').checked
            };

            document.getElementById('ai-speed-val').innerText = settings.speed.toFixed(1);
            document.getElementById('ai-pitch-val').innerText = settings.pitch.toFixed(1);

            localStorage.setItem('nex_user_settings', JSON.stringify(settings));
            window.userSettings = settings;
        }

        function loadAiSettingsUI() {
            const settings = window.userSettings;

            document.getElementById('ai-speed-slider').value = settings.speed;
            document.getElementById('ai-pitch-slider').value = settings.pitch;
            document.getElementById('ai-speed-val').innerText = settings.speed.toFixed(1);
            document.getElementById('ai-pitch-val').innerText = settings.pitch.toFixed(1);
            document.getElementById('ai-model-select').value = settings.model;
            document.getElementById('ai-memory-toggle').checked = settings.memory;

            const voiceSelect = document.getElementById('ai-voice-select');
            voiceSelect.innerHTML = '';
            const voices = window.speechSynthesis.getVoices();
            const defaultVoice = getThinklyDefaultVoiceName() || settings.voice || voices[0]?.name;

            // Add default voice first
            if (defaultVoice) {
                const defaultOption = document.createElement('option');
                defaultOption.value = defaultVoice;
                const defVoice = voices.find(v => v.name === defaultVoice);
                defaultOption.textContent = defVoice ? `${defVoice.name} (${defVoice.lang}) - Default` : defaultVoice;
                voiceSelect.appendChild(defaultOption);
            }

            // Add other voices
            voices.forEach(voice => {
                if (voice.name !== defaultVoice) {
                    const option = document.createElement('option');
                    option.value = voice.name;
                    option.textContent = `${voice.name} (${voice.lang})`;
                    voiceSelect.appendChild(option);
                }
            });
            if (defaultVoice) voiceSelect.value = defaultVoice;

            // Refresh lucide icons
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        // --- HISTORY MANAGEMENT ---
        function renderAiHistory() {
            const list = document.getElementById('ai-history-list');
            if (!list) return; // Prevent "Cannot set properties of null" error when sidebar is not yet in DOM
            const chats = JSON.parse(localStorage.getItem('neon_chats')) || [];

            list.innerHTML = '';

            if (chats.length === 0) {
                list.innerHTML = '<p class="text-center text-gray-400 text-sm py-4">No history yet</p>';
                return;
            }

            chats.forEach(chat => {
                const div = document.createElement('div');
                div.className = "p-3 rounded-lg hover:bg-gray-100 cursor-pointer text-sm truncate border border-transparent hover:border-gray-200 transition-all";
                div.innerText = chat.title || "New Conversation";
                div.onclick = () => loadChatFromHistory(chat.id);
                list.appendChild(div);
            });
        }

        window.startNewChat = function () {
            const chatOutput = document.getElementById('chatOutput');
            const expandedChatOutput = document.getElementById('expandedChatOutput');
            if (chatOutput) chatOutput.innerHTML = '';
            if (expandedChatOutput) expandedChatOutput.innerHTML = '';

            // Close thinklySidebar
            const sidebar = document.getElementById('thinklySidebar');
            const overlay = document.getElementById('thinklySidebarOverlay');
            if (sidebar) sidebar.classList.add('-translate-x-full');
            if (overlay) overlay.classList.remove('visible');
        }

        window.deleteAllChats = function () {
            if (confirm("Delete all chat history?")) {
                localStorage.removeItem('neon_chats');
                renderAiHistory();
                // Also update thinkly history
                const thinklyHistory = document.getElementById('thinklyHistoryContainer');
                if (thinklyHistory) {
                    thinklyHistory.innerHTML = '<p class="text-center text-gray-400 text-sm py-4">No history yet</p>';
                }
            }
        }

        function loadChatFromHistory(chatId) {
            console.log('Loading chat:', chatId);
            // Close thinklySidebar
            const sidebar = document.getElementById('thinklySidebar');
            const overlay = document.getElementById('thinklySidebarOverlay');
            if (sidebar) sidebar.classList.add('-translate-x-full');
            if (overlay) overlay.classList.remove('visible');
        }

        // --- IMAGE GENERATION & DROPDOWN FUNCTIONS ---
        let activeImageMode = false; // true if generating image, false if normal chat

        // Toggle Dropdown
        window.togglePlusDropdown = function (e) {
            e.stopPropagation();
            const menu = document.getElementById('plusDropdown');
            menu.classList.toggle('active');
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', function (e) {
            const menu = document.getElementById('plusDropdown');
            const btn = document.getElementById('fileButton');
            if (menu && !menu.contains(e.target) && btn && !btn.contains(e.target)) {
                menu.classList.remove('active');
            }
        });

        // Handle File Upload / Chip Creation
        const hiddenFileInput = document.getElementById('hiddenFileInput');
        if (hiddenFileInput) {
            hiddenFileInput.addEventListener('change', function (e) {
                if (e.target.files.length > 0) {
                    createChip('Upload: ' + e.target.files[0].name);
                    document.getElementById('plusDropdown').classList.remove('active');
                }
            });
        }

        window.triggerImageGenMode = function () {
            activeImageMode = true;
            createChip('Generate Image');
            document.getElementById('plusDropdown').classList.remove('active');
            const searchInput = document.getElementById('searchInput');
            searchInput.placeholder = "Describe the image...";
            searchInput.focus();
        }

        // Create iOS Style Chip
        function createChip(text) {
            const container = document.getElementById('imageChipContainer');
            container.style.display = 'flex';

            container.innerHTML = `
                <div class="image-chip-ios">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    <span>${text}</span>
                    <div class="close-btn" onclick="removeChip()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </div>
                </div>
            `;
        }

        window.removeChip = function () {
            const container = document.getElementById('imageChipContainer');
            container.innerHTML = '';
            container.style.display = 'none';
            activeImageMode = false;
            const searchInput = document.getElementById('searchInput');
            searchInput.placeholder = "Ask anything...";
            // Clear file input if needed
            const hiddenFileInput = document.getElementById('hiddenFileInput');
            if (hiddenFileInput) {
                hiddenFileInput.value = '';
            }
        }

        window.removeExpandedImageChip = function () {
            const container = document.getElementById('expandedImageChipsContainer');
            container.innerHTML = '';
            container.style.display = 'none';
            window.expandedImageGenerationMode = false;
            const searchInput = document.getElementById('expandedSearchInput');
            searchInput.placeholder = "Ask Anything...";
        }

        // Download generated image function
        window.toggleExpandedImageSettings = function (event) {
            if (event) {
                event.stopPropagation();
                event.preventDefault();
            }
            const dropdown = document.getElementById('expandedImageSettingsDropdown');
            if (dropdown) {
                const isHidden = dropdown.style.display === 'none';
                dropdown.style.display = isHidden ? 'block' : 'none';
            }
        };

        window.setExpandedImageSetting = function (type, value) {
            // Save setting
            expandedImageSettings[type] = value;

            // Reset all buttons in this group
            const dropdown = document.getElementById('expandedImageSettingsDropdown');
            if (!dropdown) return;

            const buttons = dropdown.querySelectorAll(`button[data-setting^="${type}-"]`);
            if (!buttons || buttons.length === 0) return; // FIX: Proper null check

            buttons.forEach(btn => {
                const settingKey = btn.getAttribute('data-setting');
                if (settingKey === `${type}-${value}`) {
                    // Active State
                    btn.style.background = '#000';
                    btn.style.color = '#fff';
                    btn.style.border = '1px solid #000';
                } else {
                    // Inactive State
                    btn.style.background = '#fff';
                    btn.style.color = '#000';
                    btn.style.border = '1px solid #e5e5ea';
                }
            });
        };

        window.downloadGeneratedImage = async function (url, uniqueId) {
            // Prevent default behavior and stop propagation
            if (event) {
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
            }

            const btn = event ? event.currentTarget : document.activeElement;
            if (!btn) return;

            const originalHTML = btn.innerHTML;

            // FIX: Get the CACHED image URL from the card - NO regeneration
            const card = btn.closest('.mt-2, .relative, div');
            const img = card?.querySelector('img');
            const cachedUrl = img?.src || url; // Use displayed image

            // Lock scroll position completely before any async operations
            const scrollX = window.scrollX || window.pageXOffset;
            const scrollY = window.scrollY || window.pageYOffset;

            // Freeze body scroll immediately
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.left = '0';
            document.body.style.right = '0';
            document.body.style.width = '100%';

            if (btn) {
                btn.disabled = true;
                btn.style.pointerEvents = 'none';
                btn.innerHTML = `<svg class="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;
            }

            try {
                // Download the EXACT image URL that was already generated - NO regeneration
                console.log('📥 Downloading existing image:', url);

                // Direct download without re-fetching if possible
                const link = document.createElement("a");
                link.href = url;
                link.download = `NEXBOOK-ai-${uniqueId}.png`;
                link.style.cssText = 'display:none; position:fixed; top:-9999px; left:-9999px; z-index:-1;';
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                document.body.appendChild(link);

                // Trigger download immediately
                link.click();

                // Cleanup
                setTimeout(() => {
                    if (link.parentNode) {
                        document.body.removeChild(link);
                    }
                }, 100);

                if (btn) {
                    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
                    setTimeout(() => {
                        btn.innerHTML = originalHTML;
                        btn.disabled = false;
                        btn.style.pointerEvents = 'auto';
                    }, 1000);
                }

                // Show success toast
                if (typeof showToast === 'function') {
                    showToast('✅ Image downloading...');
                }

            } catch (err) {
                console.error('Download failed:', err);
                if (typeof showToast === 'function') {
                    showToast('Download failed. Opening in new tab...', true);
                }
                // Fallback: open in new tab
                window.open(url, '_blank');
                if (btn) {
                    btn.innerHTML = originalHTML;
                    btn.disabled = false;
                    btn.style.pointerEvents = 'auto';
                }
            } finally {
                // Restore scroll position - ALWAYS run this to unlock scroll
                setTimeout(() => {
                    document.body.style.overflow = '';
                    document.body.style.position = '';
                    document.body.style.top = '';
                    document.body.style.left = '';
                    document.body.style.right = '';
                    document.body.style.width = '';

                    // Restore exact scroll position
                    window.scrollTo(scrollX, scrollY);
                }, 50);
            }
        };

        // Full Screen Image Preview Functions (New Implementation)
        window.openImagePreview = function (url) {
            const modal = document.getElementById('fullScreenImageModal');
            const img = document.getElementById('fullScreenImage');

            if (modal && img) {
                img.src = url;
                img.dataset.url = url; // Store URL for download

                modal.classList.remove('hidden');
                document.body.style.overflow = 'hidden'; // Lock scroll

                // Small timeout for animation
                setTimeout(() => {
                    modal.classList.remove('opacity-0');
                    img.classList.remove('scale-95');
                    img.classList.add('scale-100');
                }, 10);
            }
        };

        window.closeImagePreview = function () {
            const modal = document.getElementById('fullScreenImageModal');
            const img = document.getElementById('fullScreenImage');

            if (modal) {
                modal.classList.add('opacity-0');
                img.classList.remove('scale-100');
                img.classList.add('scale-95');
                closeModalWithRestore(); // Apple-style restore

                setTimeout(() => {
                    modal.classList.add('hidden');
                    img.src = '';
                }, 300);
            }
        };

        // Image Lightbox Functions (Existing Implementation)
        window.openImageLightbox = function (imageUrl) {
            let lightbox = document.getElementById('imageLightbox');
            if (!lightbox) {
                lightbox = document.createElement('div');
                lightbox.id = 'imageLightbox';
                lightbox.className = 'image-lightbox';
                lightbox.innerHTML = `
                    <button onclick="window.closeImageLightbox()" class="image-lightbox-close">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 6 6 18"></path>
                            <path d="m6 6 12 12"></path>
                        </svg>
                    </button>
                    <img src="" alt="Full Image" onclick="event.stopPropagation()">
                    <div class="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4" style="position: absolute; bottom: 32px; left: 50%; transform: translateX(-50%); display: flex; gap: 16px; z-index: 100001;" onclick="event.stopPropagation()">
                        <button onclick="window.downloadLightboxImage(event)" style="background: white; color: black; padding: 8px 24px; border-radius: 9999px; font-weight: 700; box-shadow: 0 10px 40px rgba(0,0,0,0.3); transition: all 0.2s; display: flex; align-items: center; gap: 8px; border: none; cursor: pointer; font-size: 14px;" onmouseover="this.style.background='#f3f4f6'" onmouseout="this.style.background='white'">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M12 15V3"></path>
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                <path d="m7 10 5 5 5-5"></path>
                            </svg>
                            Save
                        </button>
                    </div>
                `;
                document.body.appendChild(lightbox);

                // Close on background click
                lightbox.addEventListener('click', function (e) {
                    if (e.target === lightbox) {
                        window.closeImageLightbox();
                    }
                });
            }

            const img = lightbox.querySelector('img');
            img.src = imageUrl;
            img.dataset.url = imageUrl;
            lightbox.classList.add('active');
            openModalWithFreeze(); // Apple-style freeze
        };

        window.closeImageLightbox = function () {
            const lightbox = document.getElementById('imageLightbox');
            if (lightbox) {
                lightbox.classList.remove('active');
                closeModalWithRestore(); // Apple-style restore
            }
        };

        window.downloadLightboxImage = async function (event) {
            event.stopPropagation();
            const lightbox = document.getElementById('imageLightbox');
            const img = lightbox.querySelector('img');
            const imageUrl = img.dataset.url || img.src;
            const btn = event.currentTarget;
            const originalHTML = btn.innerHTML;

            btn.innerHTML = '<svg class="animate-spin inline-block" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Downloading...';
            btn.disabled = true;
            btn.style.pointerEvents = 'none';

            try {
                const response = await fetch(imageUrl, {
                    method: 'GET',
                    cache: 'force-cache',
                    priority: 'high',
                    mode: 'cors'
                });

                if (!response.ok) throw new Error('Download failed');

                const blob = await response.blob();
                const blobUrl = URL.createObjectURL(blob);

                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = `thinkly-ai-image-${Date.now()}.png`;
                link.style.display = 'none';
                document.body.appendChild(link);
                link.click();

                setTimeout(() => {
                    document.body.removeChild(link);
                    URL.revokeObjectURL(blobUrl);
                }, 100);

                btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> Downloaded!';
                setTimeout(() => {
                    btn.innerHTML = originalHTML;
                    btn.disabled = false;
                    btn.style.pointerEvents = 'auto';
                }, 2000);
            } catch (err) {
                console.error('Download failed:', err);
                btn.innerHTML = originalHTML;
                btn.disabled = false;
                btn.style.pointerEvents = 'auto';
                window.open(imageUrl, '_blank');
            }
        };

        // Send Logic with Pollinations AI
        window.handleMainSend = async function () {
            const input = document.getElementById('searchInput');
            const text = input.value.trim();
            if (!text) return;

            // Add User Message
            addMessageToChat('user', text);
            input.value = '';

            // Check if we are in Image Generation Mode
            if (activeImageMode) {
                addMessageToChat('ai', 'Generating image... 🎨');

                // Pollinations AI URL
                const seed = Math.floor(Math.random() * 10000);
                const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(text)}?nologo=true&seed=${seed}`;

                // Wait a bit to simulate processing, then show image
                setTimeout(() => {
                    const imgHTML = `
                        <div style="margin-top:10px; border-radius:15px; overflow:hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
                            <img src="${imageUrl}" alt="${text}" style="width:100%; height:auto; display:block;" loading="lazy">
                        </div>
                        <a href="${imageUrl}" download="generated-image.png" style="display:block; text-align:center; margin-top:5px; color:#007AFF; font-size:13px; font-weight:500;">Download Image</a>
                    `;
                    addMessageToChat('ai', imgHTML);
                    removeChip(); // Reset mode
                }, 1000);

            } else {
                // Normal Chat Logic - Use existing sendMessage if available
                if (typeof sendMessage === 'function') {
                    sendMessage();
                } else {
                    addMessageToChat('ai', 'Thinking...');
                    // Fallback: simulate response
                    setTimeout(() => {
                        addMessageToChat('ai', 'I\'m here to help! This is using the Thinkly AI system.');
                    }, 500);
                }
            }
        }

        // Helper to add message to DOM
        function addMessageToChat(sender, html) {
            const output = document.getElementById('chatOutput');
            if (!output) return;

            const div = document.createElement('div');
            div.className = `chat-message ${sender}-message`;
            div.innerHTML = html;
            output.appendChild(div);
            output.scrollTop = output.scrollHeight;
        }

        // --- SPEECH-TO-TEXT (mic button → voice input) ---
        (function () {
            var _sttRec = null;
            var _sttOn = false;

            // Inject pulse keyframe once
            if (!document.getElementById('stt-style')) {
                var ss = document.createElement('style');
                ss.id = 'stt-style';
                ss.textContent =
                    '@keyframes stt-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(1.25)}}' +
                    '.stt-listening{color:#ef4444!important;animation:stt-pulse .9s ease-in-out infinite}';
                document.head.appendChild(ss);
            }

            function _toast(msg) {
                var t = document.createElement('div');
                t.textContent = msg;
                t.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);background:#1e293b;color:#fff;padding:9px 18px;border-radius:20px;font-size:13px;z-index:9999999;pointer-events:none;white-space:nowrap;';
                document.body.appendChild(t);
                setTimeout(function () { t.remove(); }, 3500);
            }

            function _setMicIcon(button, active) {
                if (!button) return;
                const svg = button.querySelector('svg');
                if (!svg) return;

                if (active) {
                    svg.innerHTML = `
                        <path d="M11 5a1 1 0 0 1 1-1h.2a7.8 7.8 0 0 1 7.8 7.8V12a7.8 7.8 0 0 1-7.8 7.8H12a1 1 0 0 1-1-1z"></path>
                        <path d="M7 9v6"></path>
                        <path d="M4 11v2"></path>
                    `;
                } else {
                    svg.innerHTML = `
                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                        <line x1="12" y1="19" x2="12" y2="22"></line>
                    `;
                }
            }

            function _syncVoiceUi(active, inputId) {
                ['micBtn', 'expandedMicBtn'].forEach(function (buttonId) {
                    var button = document.getElementById(buttonId);
                    if (button) {
                        button.classList.remove('stt-listening', 'listening');
                        _setMicIcon(button, false);
                    }
                });

                ['inputCore', 'expandedInputCore'].forEach(function (coreId) {
                    var core = document.getElementById(coreId);
                    if (core) core.classList.remove('listening');
                });

                if (!active || !inputId) return;

                var targetButton = document.getElementById(inputId === 'expandedSearchInput' ? 'expandedMicBtn' : 'micBtn');
                var targetCore = document.getElementById(inputId === 'expandedSearchInput' ? 'expandedInputCore' : 'inputCore');

                if (targetButton) {
                    targetButton.classList.add('stt-listening', 'listening');
                    _setMicIcon(targetButton, true);
                }
                if (targetCore) targetCore.classList.add('listening');
            }

            window.startVoiceMode = function (targetRef) {
                var expEl = document.getElementById('expandedSearchInput');
                var cmpEl = document.getElementById('searchInput');
                var input = null;

                if (typeof targetRef === 'string') {
                    input = document.getElementById(targetRef);
                } else if (targetRef && targetRef.tagName) {
                    input = (expEl && expEl.offsetParent !== null) ? expEl : cmpEl;
                }

                if (!input) {
                    input = (expEl && expEl.offsetParent !== null) ? expEl : cmpEl;
                }

                // Browser support check
                var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SR) {
                    _toast('Speech recognition not supported in this browser.');
                    return;
                }

                // Toggle OFF if already listening
                if (_sttOn && _sttRec) {
                    _sttRec.stop();
                    return;
                }

                _sttRec = new SR();
                _sttRec.lang = 'hi-IN';  // handles Hinglish + English
                _sttRec.continuous = false;
                _sttRec.interimResults = true;
                _sttRec.maxAlternatives = 1;

                var lastInterim = '';

                _sttRec.onstart = function () {
                    _sttOn = true;
                    _syncVoiceUi(true, input && input.id);
                };

                _sttRec.onresult = function (e) {
                    var interim = '', final = '';
                    for (var i = e.resultIndex; i < e.results.length; i++) {
                        var txt = e.results[i][0].transcript;
                        if (e.results[i].isFinal) { final += txt; }
                        else { interim += txt; }
                    }
                    if (input) {
                        input.value = input.value.replace(lastInterim, '') + (final || interim);
                        lastInterim = final ? '' : interim;
                        input.style.height = 'auto';
                        input.style.height = Math.min(input.scrollHeight, 200) + 'px';
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                };

                _sttRec.onerror = function (e) {
                    _sttOn = false;
                    _syncVoiceUi(false);
                    if (e.error === 'not-allowed') _toast('Mic blocked. Allow microphone access.');
                    else if (e.error === 'no-speech') _toast('No speech. Tap mic and speak clearly.');
                    else _toast('Mic error: ' + e.error);
                };

                _sttRec.onend = function () {
                    _sttOn = false;
                    _sttRec = null;
                    _syncVoiceUi(false);
                    if (input) input.focus();
                };

                try { _sttRec.start(); }
                catch (err) {
                    _sttOn = false;
                    _syncVoiceUi(false);
                    _toast('Could not start microphone.');
                }
            };

            window.closeVoiceMode = function () {
                if (_sttOn && _sttRec) _sttRec.stop();
                window.speechSynthesis.cancel();
            };
        })();

        // --- MESSAGE ACTION FUNCTIONS ---
        window.copyMessage = function (index) {
            // Stop event propagation
            const event = window.event;
            if (event) {
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
            }

            // Access global chatHistory array
            if (!chatHistory || !chatHistory[index]) {
                console.error('❌ Chat message not found at index:', index);
                return;
            }

            const msg = chatHistory[index];
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = msg.text;
            const textContent = tempDiv.textContent || tempDiv.innerText;

            // Copy to clipboard with fallback for mobile
            const copyToClipboard = (text) => {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    return navigator.clipboard.writeText(text);
                } else {
                    // Fallback for older browsers/mobile
                    const textarea = document.createElement('textarea');
                    textarea.value = text;
                    textarea.style.position = 'fixed';
                    textarea.style.opacity = '0';
                    document.body.appendChild(textarea);
                    textarea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textarea);
                    return Promise.resolve();
                }
            };

            copyToClipboard(textContent).then(() => {
                console.log('✅ Copied to clipboard:', textContent.substring(0, 50));
                // Visual feedback
                const button = event ? event.currentTarget : null;
                if (button) {
                    const originalHTML = button.innerHTML;
                    button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
                    setTimeout(() => {
                        button.innerHTML = originalHTML;
                        if (typeof lucide !== 'undefined') lucide.createIcons();
                    }, 1500);
                }
            }).catch(err => {
                console.error('❌ Copy failed:', err);
                alert('Copied to clipboard!'); // Fallback notification
            });
        }

        window.shareMessage = function (index) {
            // Stop event propagation
            const event = window.event;
            if (event) {
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
            }

            // Access global chatHistory array
            if (!chatHistory || !chatHistory[index]) {
                console.error('❌ Chat message not found at index:', index);
                return;
            }

            const msg = chatHistory[index];
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = msg.text;
            const textContent = tempDiv.textContent || tempDiv.innerText;

            // Prepare share data with nexbookai.com link
            const shareText = textContent + '\n\nnexbookai.com';
            const shareData = {
                title: 'NEXBOOKAI Chat',
                text: shareText
            };

            // Use Web Share API if available (mobile/modern browsers)
            if (navigator.share) {
                navigator.share(shareData)
                    .then(() => {
                        console.log('✅ Shared successfully');
                        if (typeof showToast === 'function') {
                            showToast('✅ Shared successfully!');
                        }
                    })
                    .catch((err) => {
                        console.log('❌ Share cancelled or failed:', err);
                    });
            } else {
                // Fallback: Copy to clipboard
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(textContent).then(() => {
                        if (typeof showToast === 'function') {
                            showToast('📋 Copied to clipboard! You can now share it.');
                        } else {
                            alert('Copied to clipboard! You can now share it.');
                        }
                    }).catch((err) => {
                        console.error('❌ Copy failed:', err);
                        alert('Share not supported. Text: ' + textContent.substring(0, 100));
                    });
                } else {
                    // Last resort fallback
                    alert('Share not supported. Please copy manually:\n\n' + textContent.substring(0, 200));
                }
            }
        }

        window.retryMessage = async function (index) {
            // Stop event propagation
            if (window.event) {
                window.event.preventDefault();
                window.event.stopPropagation();
            }

            console.log('🔄 Retry message at index:', index);

            if (!chatHistory || !chatHistory[index]) {
                console.error('❌ Chat message not found at index:', index);
                return;
            }

            // Find the user message before this AI message
            let userMessageIndex = -1;
            for (let i = index - 1; i >= 0; i--) {
                if (chatHistory[i].type === 'user') {
                    userMessageIndex = i;
                    break;
                }
            }

            if (userMessageIndex === -1) {
                console.error('❌ No user message found to retry');
                return;
            }

            // Get the user's message
            const userMsg = chatHistory[userMessageIndex];
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = userMsg.text;
            const userMessage = tempDiv.textContent || tempDiv.innerText;

            // Remove the AI message we're retrying
            chatHistory.splice(index, 1);

            // Add thinking message
            chatHistory.push({ type: 'ai', text: '<span class="thinking-shine">Thinking...</span>', thinking: true });

            // Get renderChat function
            const thinklyAiHero = document.getElementById('thinkly-ai-hero');
            const renderChat = thinklyAiHero?.renderChat;
            if (renderChat) renderChat();

            try {
                // Get new AI response using Netlify function
                const retryMessage = chatHistory
                    .filter(msg => msg.type === 'user' && !msg.excludeFromAiContext)
                    .slice(-3)
                    .map(msg => msg.text.replace(/<[^>]*>/g, ''))
                    .join('\n');
                const response = await fetch('/.netlify/functions/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: retryMessage })
                });

                const data = await response.json();
                const aiResponse = data.reply || "No response received.";

                // Remove thinking message
                chatHistory.pop();

                // Add new response
                chatHistory.push({ type: 'ai', text: aiResponse });
                if (renderChat) renderChat();

                console.log('✅ Retry successful');
            } catch (error) {
                console.error('❌ Retry failed:', error);
                chatHistory.pop();
                chatHistory.push({ type: 'ai', text: 'Sorry, retry failed. Please try again.' });
                if (renderChat) renderChat();
            }
        }

        window.speakMessage = function (index, buttonElement) {
            const thinklyAiHero = document.getElementById('thinkly-ai-hero');
            if (!thinklyAiHero || !thinklyAiHero.chatHistory) return;

            const msg = thinklyAiHero.chatHistory[index];
            if (!msg) return;

            // Get text content
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = msg.text;
            const textContent = tempDiv.textContent || tempDiv.innerText;

            // Get icon element
            const iconElement = document.getElementById(`ttsIcon-${index}`);

            // Use rock-solid TTS toggle
            toggleTTS(textContent, iconElement);
        }

        // --- THREE.JS ORB LOGIC (Simplified) ---
        function initThreeJSOrb() {
            const container = document.getElementById('canvas-container');
            if (container.innerHTML !== "") return;

            if (typeof THREE === 'undefined') {
                console.warn('Three.js not loaded yet');
                return;
            }

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

            renderer.setSize(window.innerWidth, window.innerHeight);
            container.appendChild(renderer.domElement);

            const geometry = new THREE.SphereGeometry(1, 32, 32);
            const material = new THREE.MeshPhongMaterial({
                color: 0x3b82f6,
                emissive: 0x1e40af,
                shininess: 100,
                transparent: true,
                opacity: 0.8
            });
            const sphere = new THREE.Mesh(geometry, material);
            scene.add(sphere);

            const light = new THREE.PointLight(0xffffff, 1, 100);
            light.position.set(0, 0, 10);
            scene.add(light);

            camera.position.z = 3;

            function animate() {
                requestAnimationFrame(animate);
                sphere.rotation.x += 0.01;
                sphere.rotation.y += 0.01;
                renderer.render(scene, camera);
            }
            animate();

            window.addEventListener('resize', () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            });
        }

        // --- CONNECT MENU BUTTON TO SIDEBAR ---
        document.addEventListener('DOMContentLoaded', () => {
            // Wait for voices to load
            if (window.speechSynthesis) {
                window.speechSynthesis.onvoiceschanged = () => {
                    console.log('Voices loaded');
                };
            }

            // Connect the 3-line menu button in Thinkly AI to open sidebar
            const menuBtn = document.getElementById('thinklyMenuButton');
            if (menuBtn) {
                const newBtn = menuBtn.cloneNode(true);
                menuBtn.parentNode.replaceChild(newBtn, menuBtn);

                newBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleAiSidebar();
                });

                console.log('✅ Menu button connected to sidebar');
            }

            // Initialize icons
            setTimeout(() => {
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }, 500);
        });
