// === Block 30 ===
document.addEventListener("DOMContentLoaded", () => {
    const expandedView = document.getElementById('expandedView');
    const expandedInput = document.getElementById('expandedSearchInput');
    const expandedChatOutput = document.getElementById('expandedChatOutput');
    const inputArea = document.querySelector('#thinkly-ai-hero .expanded-input-area');

    if (!expandedInput || !expandedChatOutput || !expandedView) return;

    // Visual Viewport API for keyboard handling (WhatsApp style)
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
            // Only adjust when chat is visible
            if (!expandedView.classList.contains('visible')) return;

            // The final keyboard controller owns viewport sizing; this block only keeps the latest
            // message visible so older resize handlers cannot race the composer position.
            requestAnimationFrame(() => {
                expandedChatOutput.scrollTop = expandedChatOutput.scrollHeight;
            });
        });
    }

    // When keyboard opens (input focused)
    expandedInput.addEventListener('focus', () => {
        setTimeout(() => {
            expandedChatOutput.scrollTop = expandedChatOutput.scrollHeight;
        }, 300);
    });

    // While typing, keep scroll at bottom
    expandedInput.addEventListener('input', () => {
        expandedChatOutput.scrollTop = expandedChatOutput.scrollHeight;
    });

    // Auto-scroll when new messages appear
    const scrollObserver = new MutationObserver(() => {
        if (expandedView.classList.contains('visible')) {
            expandedChatOutput.scrollTop = expandedChatOutput.scrollHeight;
        }
    });

    scrollObserver.observe(expandedChatOutput, {
        childList: true,
        subtree: true
    });
});

// === Block 31 ===
document.addEventListener('DOMContentLoaded', () => {
    // 1. Elements selection
    const plusBtn = document.getElementById('expandedFileButton');
    const dropdown = document.getElementById('expandedAttachmentDropdown');
    const input = document.getElementById('expandedSearchInput');

    // 2. FORCE FIX: Direct Click Handler
    if (plusBtn && dropdown) {
        // Remove old listeners by cloning (optional but safer)
        const newBtn = plusBtn.cloneNode(true);
        plusBtn.parentNode.replaceChild(newBtn, plusBtn);

        // Re-select the new button and dropdown (since it's inside the button)
        const activeBtn = document.getElementById('expandedFileButton');
        const activeDropdown = document.getElementById('expandedAttachmentDropdown');

        activeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation(); // Stop bubbling

            // Toggle Logic
            const isVisible = activeDropdown.classList.contains('show');

            // Close all other dropdowns first
            document.querySelectorAll('.attachment-dropdown').forEach(el => el.classList.remove('show'));

            if (!isVisible) {
                activeDropdown.classList.add('show');
                console.log("✅ Plus Menu Opened");
            } else {
                activeDropdown.classList.remove('show');
            }
        });

        // Close on outside click
        document.addEventListener('click', (e) => {
            if (activeBtn && !activeBtn.contains(e.target) && activeDropdown) {
                activeDropdown.classList.remove('show');
            }
        });

        // --- FIX IMAGE GENERATION CLICK ---
        // Manually attach click events to dropdown items
        const imgGenOption = activeDropdown.querySelector('.attachment-option:first-child');
        const uploadOption = activeDropdown.querySelector('.attachment-option:last-child');

        if (imgGenOption) {
            imgGenOption.onclick = (e) => {
                e.stopPropagation();
                activeDropdown.classList.remove('show');

                // Trigger Image Mode
                console.log("📸 Image Mode Triggered");
                if (window.handleExpandedImageGeneration) {
                    window.handleExpandedImageGeneration();
                } else {
                    alert("Image generation loading...");
                }
            };
        }

        if (uploadOption) {
            uploadOption.onclick = (e) => {
                e.stopPropagation();
                activeDropdown.classList.remove('show');
                if (window.handleExpandedFileUpload) window.handleExpandedFileUpload();
            };
        }
    }
});

// 3. Image Generation Logic Fix (Ensure Prompt is not empty)
window.handleExpandedImageGeneration = function () {
    window.expandedImageGenerationMode = true;

    // Show UI feedback
    const container = document.getElementById('expandedImageChipsContainer');
    if (container) {
        container.style.display = 'flex';
        container.innerHTML = `
    <div class="image-chip-ios" style="background:#e0f2fe; color:#0284c7; border:1px solid #bae6fd; padding: 8px 12px; border-radius: 8px; display: flex; align-items: center; gap: 8px;">
        <span>✨ Image Gen Active</span>
        <div class="close-btn" onclick="window.closeImageChip(event)" style="cursor: pointer; font-weight: bold; font-size: 18px;">×</div>
    </div>
`;
    }

    // Focus Input and change placeholder
    const input = document.getElementById('expandedSearchInput');
    if (input) {
        input.placeholder = "Describe the image you want to create...";
        input.focus();
    }
}

// 4. Helper to close chip
window.closeImageChip = function (e) {
    if (e) e.stopPropagation();
    window.expandedImageGenerationMode = false;
    const container = document.getElementById('expandedImageChipsContainer');
    if (container) container.style.display = 'none';
    const input = document.getElementById('expandedSearchInput');
    if (input) input.placeholder = "Ask anything...";
}

// === Block 32 ===
// --- ROBUST IMAGE OPENER FUNCTION ---
window.openImageLightbox = function (imageUrl) {
    console.log("📸 Opening Image:", imageUrl);

    // 1. Remove purana lightbox agar koi hai
    const existing = document.getElementById('imageLightbox');
    if (existing) existing.remove();

    // 2. Naya Lightbox create karein
    const lightbox = document.createElement('div');
    lightbox.id = 'imageLightbox';
    lightbox.className = 'image-lightbox';

    // Body scroll lock
    document.body.style.overflow = 'hidden';

    lightbox.innerHTML = `
    <button onclick="window.closeImageLightbox()" style="position:absolute; top:20px; right:20px; z-index:2147483648; background:rgba(255,255,255,0.2); border-radius:50%; width:44px; height:44px; display:flex; align-items:center; justify-content:center; cursor:pointer; border:none; backdrop-filter:blur(5px);">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
    </button>
    
    <img src="${imageUrl}" style="max-width:95%; max-height:80vh; object-fit:contain; border-radius:12px; box-shadow:0 20px 50px rgba(0,0,0,0.5); transform:scale(0.9); transition:transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);" onload="this.style.transform='scale(1)'">
    
    <div style="position:absolute; bottom:40px; left:0; width:100%; display:flex; justify-content:center; z-index:2147483648;">
        <button onclick="window.downloadGeneratedImage(this, '${imageUrl}')" style="background:white; color:black; padding:12px 30px; border-radius:30px; font-weight:700; border:none; display:flex; align-items:center; gap:8px; box-shadow:0 5px 20px rgba(0,0,0,0.4); transform:translateY(0); transition:all 0.2s;">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Save Image
        </button>
    </div>
`;

    // 3. Append to body
    document.body.appendChild(lightbox);

    // 4. Show with animation
    requestAnimationFrame(() => {
        lightbox.classList.add('active');
    });

    // Close on background click
    lightbox.onclick = (e) => {
        if (e.target === lightbox) window.closeImageLightbox();
    };
};

window.closeImageLightbox = function () {
    const lightbox = document.getElementById('imageLightbox');
    if (lightbox) {
        lightbox.classList.remove('active');
        setTimeout(() => lightbox.remove(), 300);
        document.body.style.overflow = '';
    }
};

// --- COMPLETE CHAT SYSTEM WITH ISOLATION ---\n    // (Avoiding redeclaration - using unique variable names)\n    \n    let activeChatId = null;\n    let activeChatMessages = []; // Current session messages\n    const STORAGE_KEY = 'thinkly_all_chats_v3'; // Fresh Storage Key\n    const ACTIVE_KEY = 'thinkly_active_id_v3';\n\n    // --- INITIALIZATION ---\n    document.addEventListener('DOMContentLoaded', () => {\n        // FIX: Always create new chat session, never auto-load old chat\n        createNewChatSession();\n        setupPlusButton();\n        renderSidebarHistory();\n    });

// --- NEW CHAT LOGIC (ISOLATED) ---
window.startNewChat = function () {
    console.log("🔥 Creating Totally New Isolated Chat...");
    createNewChatSession();

    // Close Sidebar on Mobile
    const sidebar = document.getElementById('thinklySidebar');
    const overlay = document.getElementById('thinklySidebarOverlay');
    if (sidebar) sidebar.style.transform = 'translateX(-100%)';
    if (overlay) overlay.classList.remove('visible');
};

function createNewChatSession() {
    // 1. Generate Unique ID
    const newId = 'chat_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    activeChatId = newId;
    activeChatMessages = []; // Clear local array completely

    // 2. Clear UI immediately
    const output1 = document.getElementById('chatOutput');
    const output2 = document.getElementById('expandedChatOutput');
    if (output1) output1.innerHTML = '';
    if (output2) output2.innerHTML = '';

    // 3. Reset inputs
    document.querySelectorAll('textarea').forEach(el => {
        el.value = '';
        el.style.height = 'auto';
    });

    // 4. Save Active State
    localStorage.setItem(ACTIVE_KEY, newId);

    // 5. Save Empty Session to Storage immediately (Complete Isolation)
    saveChatToStorage();
    renderSidebarHistory();

    console.log("✅ New Isolated Chat:", newId);
}

// --- SAVE & LOAD SYSTEM ---
function saveChatToStorage() {
    const allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const existingIndex = allChats.findIndex(c => c.id === activeChatId);

    // Determine Title (First user message or 'New Chat')
    let title = 'New Conversation';
    const firstUserMsg = activeChatMessages.find(m => m.type === 'user');
    if (firstUserMsg) {
        const cleanText = firstUserMsg.text.replace(/<[^>]*>/g, ''); // Strip HTML
        title = cleanText.substring(0, 30) + (cleanText.length > 30 ? '...' : '');
    }

    const chatObj = {
        id: activeChatId,
        title: title,
        messages: activeChatMessages,
        timestamp: Date.now()
    };

    if (existingIndex > -1) {
        allChats[existingIndex] = chatObj; // Update existing
    } else {
        allChats.unshift(chatObj); // Insert new at top
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(allChats));
    renderSidebarHistory();
}

function loadChatById(id) {
    const allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const chat = allChats.find(c => c.id === id);

    if (chat) {
        activeChatId = chat.id;
        activeChatMessages = chat.messages || [];
        localStorage.setItem(ACTIVE_KEY, activeChatId);
        renderChatUI(); // Re-render messages
    } else {
        createNewChatSession(); // Fallback
    }
}

// --- RENDER UI ---
// --- RENDER UI ( nex Style: Icons Below Bubble) ---
// --- RENDER UI (Final nex Style: Icons Outside & Below) ---
// --- RENDER UI (nex Style: Icons Outside & Below) ---
function thinklySpeakerSvg(size = 16) {
    return `
        <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 5L6 9H3v6h3l5 4V5z"></path>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M18.36 5.64a9 9 0 0 1 0 12.72"></path>
        </svg>`;
}

function renderChatUI() {
    const output1 = document.getElementById('chatOutput');
    const output2 = document.getElementById('expandedChatOutput');

    if (output1) output1.innerHTML = '';
    if (output2) output2.innerHTML = '';

    window.activeChatMessages.forEach((msg, index) => {
        // 1. MAIN WRAPPER (पूरा कंटेनर)
        const wrapper = document.createElement('div');
        wrapper.className = `w-full flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'} mb-6`;

        // 2. MESSAGE BUBBLE (सिर्फ टेक्स्ट)
        const bubble = document.createElement('div');
        bubble.className = `chat-message ${msg.type === 'user' ? 'user-message' : 'ai-message ai-message-content'} max-w-[88%] shadow-sm px-4 py-2 rounded-2xl`;

        // Add parsing here
        if (msg.type === 'user') {
            bubble.innerHTML = window.__thinklyMessageRenderer?.buildUserMessageMarkup
                ? window.__thinklyMessageRenderer.buildUserMessageMarkup(msg)
                : msg.text;
        } else if (msg.thinking) {
            bubble.innerHTML = msg.text;
        } else {
            bubble.innerHTML = typeof marked !== 'undefined' ? marked.parse(msg.text) : msg.text;
        }

        wrapper.appendChild(bubble);

        // 3. ACTION BUTTONS (बबल के नीचे)
        const actionsContainer = document.createElement('div');
        actionsContainer.className = "flex items-center gap-3 mt-1 text-gray-400 transition-all duration-200";

        // --- AI MESSAGE BUTTONS (Speaker, Copy, Share) ---
        if (msg.type === 'ai' && !msg.thinking && msg.text && !msg.text.includes('image-gen-card')) {
            actionsContainer.classList.add('pl-2', 'justify-start'); // Left Align

            actionsContainer.innerHTML = `
            <button onclick="window.shareTextFromChat(${index})" class="hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-colors">
                 <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                </svg>
            </button>

            <button id="tts-btn-${index}" onclick="window.speakTextFromChat(${index})" class="hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-colors">
                 ${thinklySpeakerSvg(18)}
            </button>

            <button id="ai-copy-btn-${index}" onclick="window.copyTextFromChat(${index}, 'ai')" class="hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-all active:scale-90">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
            </button>
        `;
            wrapper.appendChild(actionsContainer);
        }

        // --- USER MESSAGE BUTTONS (Just Copy) ---
        else if (msg.type === 'user') {
            actionsContainer.classList.add('pr-2', 'justify-end'); // Right Align

            actionsContainer.innerHTML = `
            <button id="user-copy-btn-${index}" onclick="window.copyTextFromChat(${index}, 'user')" class="hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
            </button>
        `;
            wrapper.appendChild(actionsContainer);
        }

        if (output1) output1.appendChild(wrapper.cloneNode(true));
        if (output2) output2.appendChild(wrapper.cloneNode(true));
    });

    if (output2) output2.scrollTop = output2.scrollHeight;
}

function renderSidebarHistory() {
    const list = document.getElementById('thinklyHistoryContainer');
    if (!list) return;

    const allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    list.innerHTML = '';

    if (allChats.length === 0) {
        list.innerHTML = '<p class="text-center text-gray-400 text-xs py-4">No history yet</p>';
        return;
    }

    allChats.forEach(chat => {
        const isActive = chat.id === activeChatId;
        const item = document.createElement('div');
        item.className = `p-3 rounded-lg cursor-pointer text-sm border mb-2 transition-all ${isActive ? 'bg-gray-100 border-blue-200 shadow-sm' : 'hover:bg-gray-100 border-transparent'}`;
        item.innerHTML = `
        <div class="font-semibold text-gray-800 truncate">${chat.title}</div>
        <div class="text-xs text-gray-400 flex justify-between mt-1">
            <span>${new Date(chat.timestamp).toLocaleDateString()}</span>
            ${isActive ? '<span class="text-black font-bold">Active</span>' : ''}
        </div>
    `;
        item.onclick = () => {
            loadChatById(chat.id);
            // Close sidebar on mobile
            const sidebar = document.getElementById('thinklySidebar');
            const overlay = document.getElementById('thinklySidebarOverlay');
            if (sidebar) sidebar.style.transform = 'translateX(-100%)';
            if (overlay) overlay.classList.remove('visible');
        };
        list.appendChild(item);
    });
}

// --- PLUS BUTTON & KEYBOARD FIX ---
function setupPlusButton() {
    const plusBtn = document.getElementById('expandedFileButton');
    const dropdown = document.getElementById('expandedAttachmentDropdown');
    const input = document.getElementById('expandedSearchInput');

    if (plusBtn && dropdown) {
        // Prevent default mousedown to stop input blur (KEYBOARD STAYS OPEN)
        plusBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
        });

        plusBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
        }, { passive: false });

        plusBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const isVisible = dropdown.classList.contains('show');

            // Hide all first
            document.querySelectorAll('.attachment-dropdown').forEach(el => el.classList.remove('show'));

            if (!isVisible) {
                dropdown.classList.add('show');
            } else {
                dropdown.classList.remove('show');
            }

            // Keep input focused (Keyboard stays open)
            setTimeout(() => {
                if (input) input.focus();
            }, 10);
        });

        // Close on outside click
        document.addEventListener('click', (e) => {
            if (plusBtn && !plusBtn.contains(e.target) && dropdown && !dropdown.contains(e.target)) {
                dropdown.classList.remove('show');
            }
        });
    }
}

// --- ACTION ICONS FUNCTIONS ---
// --- UPDATED: Copy Function with Animation ---
// --- COPY FUNCTION WITH ANIMATION ---
window.copyTextFromChat = function (index, type) {
    const msg = window.activeChatMessages[index];
    if (!msg || !msg.text) return;


    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = msg.text;
    let cleanText = tempDiv.innerText || tempDiv.textContent;
    if (type === 'ai') cleanText = cleanText.replace('Creating image...', '').trim();

    if (!cleanText) return;

    // कॉपी करें
    navigator.clipboard.writeText(cleanText).then(() => {
        // सही बटन ढूँढें (User या AI)
        const btnId = type === 'user' ? `user-copy-btn-${index}` : `ai-copy-btn-${index}`;
        const button = document.getElementById(btnId);

        if (!button) return;

        // पुराना आइकन सेव करें
        const originalHTML = button.innerHTML;

        // नया "Tick/Check" आइकन दिखाएं
        button.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    `;

        // 1.5 सेकंड बाद वापस पहले जैसा करें
        setTimeout(() => {
            button.innerHTML = originalHTML;
        }, 1500);

    }).catch(err => {
        console.error('Failed to copy', err);
    });
};

// This function is now handled by the advanced TTS system above
// Keeping for backward compatibility
window.speakTextFromChat = window.speakTextFromChat || function (index) {
    const msg = activeChatMessages[index];
    if (msg) {
        const button = document.getElementById(`tts-btn-${index}`);

        // Check if already speaking this message
        if (synth.speaking && currentSpeakingIndex === index) {
            synth.cancel();
            currentSpeakingIndex = null;
            if (button) {
                button.style.color = '';
                button.innerHTML = thinklySpeakerSvg(16);
            }
            return;
        }

        // Stop any other playing message
        synth.cancel();
        if (currentSpeakingIndex !== null) {
            const oldButton = document.getElementById(`tts-btn-${currentSpeakingIndex}`);
            if (oldButton) {
                oldButton.style.color = '';
                oldButton.innerHTML = thinklySpeakerSvg(16);
            }
        }

        currentSpeakingIndex = index;

        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = msg.text;
        let cleanText = (tempDiv.innerText || tempDiv.textContent).replace(/[*#_`]/g, '').trim();

        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = THINKLY_DEFAULT_TTS_LANG;
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        // Get Indian voices (Hindi/English India)
        const voices = synth.getVoices();
        const indianVoice = voices.find(v =>
            v.lang.includes('hi-IN') || v.lang.includes('en-IN') ||
            v.name.includes('India') || v.name.includes('Hindi') ||
            v.name.includes('Rishi') || v.name.includes('Lekha') ||
            v.name.includes('Nisha') || v.name.includes('Veena')
        );

        if (indianVoice) utterance.voice = indianVoice;

        // Change icon to pause
        if (button) {
            button.style.color = '#2563eb';
            button.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="6" y="4" width="4" height="16"></rect>
                <rect x="14" y="4" width="4" height="16"></rect>
            </svg>`;
        }

        utterance.onend = () => {
            currentSpeakingIndex = null;
            if (button) {
                button.style.color = '';
                button.innerHTML = thinklySpeakerSvg(16);
            }
        };

        synth.speak(utterance);
    }
};

window.retryChatResponse = async function () {
    // Remove last AI message and regenerate response
    if (activeChatMessages.length > 0) {
        const lastMsg = activeChatMessages[activeChatMessages.length - 1];
        if (lastMsg.type === 'ai' && !lastMsg.thinking) {
            activeChatMessages.pop(); // Remove AI answer
            const lastUserMsg = activeChatMessages[activeChatMessages.length - 1]; // Get prompt
            if (lastUserMsg && lastUserMsg.type === 'user') {
                // Add thinking message
                activeChatMessages.push({ type: 'ai', text: 'Thinking...', thinking: true });
                renderChatUI();

                try {
                    // Get user's original message text
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = lastUserMsg.text;
                    const userMessage = tempDiv.textContent.trim();

                    // Fetch new AI response
                    const aiResponse = await fetchAIResponse(userMessage);
                    activeChatMessages.pop(); // Remove "Thinking..."

                    // Use marked.js for markdown if available
                    const formattedResponse = typeof marked !== 'undefined' ? marked.parse(aiResponse) : aiResponse;
                    activeChatMessages.push({ type: 'ai', text: formattedResponse });
                    renderChatUI();
                    saveChatToStorage();
                } catch (error) {
                    console.error('Retry failed:', error);
                    activeChatMessages.pop();
                    activeChatMessages.push({ type: 'ai', text: 'Sorry, regeneration failed. Please try again.' });
                    renderChatUI();
                    saveChatToStorage();
                }
            }
        }
    }
};

// --- INTEGRATE WITH EXISTING SEND ---
// Watch and wrap the real handleSend so activeChatMessages stays in sync (no simulated fallback)
(function watchHandleSend() {
    let lastBase = null;
    const wrap = () => {
        const baseSend = window.handleSend;
        if (typeof baseSend !== 'function') return;

        // If already wrapped around this base, skip
        if (baseSend.__wrappedForActiveChat) return;

        const wrapped = async function (inputElement, buttonElement, isPill, pillText) {
            await baseSend(inputElement, buttonElement, isPill, pillText);

            // Sync new storage with primary chat history
            if (Array.isArray(window.chatHistory)) {
                window.activeChatMessages = [...window.chatHistory];
                if (typeof saveChatToStorage === 'function') saveChatToStorage();
            }

            if (typeof renderChatUI === 'function') {
                renderChatUI();
            }
        };

        wrapped.__wrappedForActiveChat = true;
        window.handleSend = wrapped;
        lastBase = baseSend;
    };

    // Initial attempt + periodic re-check to catch late script loads
    wrap();
    let attempts = 0;
    const interval = setInterval(() => {
        attempts += 1;
        wrap();
        if (attempts > 120) { // ~60s safeguard
            clearInterval(interval);
        }
    }, 500);
})();

// --- Fix: Ensure onClick works on generated images ---
document.addEventListener('click', function (e) {
    const card = e.target.closest('.image-gen-card');
    if (card && card.classList.contains('ready')) { // Only if unlocked
        const img = card.querySelector('img');
        if (img && img.src) {
            // Agar download button par click nahi kiya to image kholo
            if (!e.target.closest('.download-btn')) {
                window.openImageLightbox(img.src);
            }
        }
    }
});

// --- IMAGE UNLOCK & HQ DOWNLOAD SYSTEM ---

// Auto-detect image load to unlock
document.addEventListener('load', function (e) {
    if (e.target.tagName === 'IMG' && e.target.closest('.image-gen-card')) {
        const card = e.target.closest('.image-gen-card');
        const img = e.target;

        // Check if real image loaded (not placeholder)
        if (img.src && !img.src.includes('placeholder') && img.complete && img.naturalHeight > 0) {
            setTimeout(() => {
                card.classList.add('ready'); // Unlock click

                // Hide loading animation elements
                const shine = card.querySelector('.animate-shine-intense');
                if (shine) shine.style.display = 'none';

                // Show download button
                const dlBtn = card.querySelector('.download-btn');
                if (dlBtn) dlBtn.style.display = 'flex';
            }, 500); // Slight delay for smooth effect
        }
    }
}, true);

// High Quality Download with Date - Clean implementation
window.downloadGeneratedImage = async function (btn, imageUrl) {
    if (!btn || !imageUrl) {
        console.error('Download failed: Missing button or URL');
        return;
    }

    const originalHTML = btn.innerHTML;

    // Loading Spinner
    btn.innerHTML = `<svg class="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;
    btn.style.pointerEvents = 'none';
    btn.disabled = true;

    try {
        console.log("🔽 Starting download for:", imageUrl);

        // 1. Fetch image as blob
        const response = await fetch(imageUrl, { mode: 'cors' });
        if (!response.ok) throw new Error('Network response was not ok');

        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);

        // 2. Create filename
        const filename = `NEXBOOK-AI-${Date.now()}.png`;

        // 3. Trigger Download
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();

        // Cleanup
        URL.revokeObjectURL(blobUrl);

        console.log("✅ Download completed:", filename);

        // Success Tick
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        btn.style.background = 'rgba(34, 197, 94, 0.2)';

    } catch (err) {
        console.error('❌ Download failed:', err);
        alert('Download failed');
        btn.innerHTML = originalHTML;
        btn.style.background = '';
    } finally {
        // Reset button after 2s
        setTimeout(() => {
            btn.innerHTML = originalHTML;
            btn.style.background = '';
            btn.style.pointerEvents = 'auto';
            btn.disabled = false;
        }, 2000);
    }
};

// --- FORCE 3-DOT MENU VISIBILITY ---
// Override render function to remove opacity classes
setTimeout(() => {
    const oldRender = window.renderThinklyHistory;
    if (oldRender) {
        window.renderThinklyHistory = function () {
            oldRender.apply(this, arguments); // Run original logic first

            // Then force visibility updates
            setTimeout(() => {
                document.querySelectorAll('#thinklyHistoryContainer button').forEach(btn => {
                    if (btn.querySelector('svg[width="16"]')) { // 3-dot button detection
                        btn.classList.remove('opacity-0', 'group-hover:opacity-100'); // Remove hide logic
                        btn.classList.add('history-menu-btn'); // Add visible style
                    }
                });
            }, 50);
        };
    }
}, 1000);

// --- IMAGE SETTINGS CHIP MENU FIX ---

// Global toggle function
window.toggleImageSettings = function (event) {
    event.preventDefault();
    event.stopPropagation();

    const dropdown = document.getElementById('expandedImageSettingsDropdown');
    if (dropdown) {
        const isHidden = getComputedStyle(dropdown).display === 'none';
        // Toggle Display
        dropdown.style.display = isHidden ? 'block' : 'none';

        console.log("⚙️ Settings Toggle:", isHidden ? "OPEN" : "CLOSE");
    } else {
        console.error("❌ Settings Dropdown Not Found!");
    }
};

// Close settings when clicking outside
document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('expandedImageSettingsDropdown');
    const chip = e.target.closest('.image-chip-ios');

    if (dropdown && dropdown.style.display === 'block') {
        if (!dropdown.contains(e.target) && !chip) {
            dropdown.style.display = 'none';
        }
    }
});

// === Block 33 ===
const synth = window.speechSynthesis;
let voiceList = [];
let currentSpeakingIndex = null; // Track currently playing message

// 1. Robust Voice Loader (Wait for voices to be ready)
function loadVoices() {
    return new Promise((resolve) => {
        let voices = synth.getVoices();
        if (voices.length !== 0) {
            voiceList = voices;
            resolve(voices);
        } else {
            synth.onvoiceschanged = () => {
                voiceList = synth.getVoices();
                resolve(voiceList);
            };
        }
    });
}

// 2. Smart Voice Selector (Prioritizes Indian > Google > Microsoft)
function getBestVoice() {
    if (typeof getPreferredThinklyVoice === 'function') {
        const preferredVoice = getPreferredThinklyVoice();
        if (preferredVoice) return preferredVoice;
    }

    // Agar koi saved voice nahi hai, to Best Indian Voice dhundein
    // Priority 1: Google Hindi/Indian English (Very Clear)
    let selectedVoice = voiceList.find(v => v.name.includes("Google") && (v.lang === "en-IN" || v.lang === "hi-IN"));

    // Priority 2: Microsoft Indian English (Clear)
    if (!selectedVoice) {
        selectedVoice = voiceList.find(v => v.name.includes("India") || v.name.includes("Rishi") || v.name.includes("Heera"));
    }

    // Priority 3: Any English (Fall back to clear US voice if Indian not found)
    if (!selectedVoice) {
        selectedVoice = voiceList.find(v => v.name.includes("Google US English"));
    }

    return selectedVoice || voiceList[0];
}

// 3. Main Speak Function
async function speakTheText(textToSpeak, buttonElement, messageIndex) {
    // CASE 1: अगर वही मैसेज प्ले हो रहा है, तो STOP करें
    if (synth.speaking && currentSpeakingIndex === messageIndex) {
        synth.cancel();
        currentSpeakingIndex = null;

        // Icon को वापस नार्मल करें
        if (buttonElement) {
            buttonElement.style.color = '';
            buttonElement.classList.remove('md:animate-pulse');
            buttonElement.innerHTML = thinklySpeakerSvg(16);
        }
        console.log('🛑 TTS Stopped manually.');
        return;
    }

    if (synth.speaking) {
        synth.cancel();

        if (currentSpeakingIndex !== null) {
            const oldButton = document.getElementById(`tts-btn-${currentSpeakingIndex}`);
            if (oldButton) {
                oldButton.style.color = '';
                oldButton.classList.remove('md:animate-pulse');
                oldButton.innerHTML = thinklySpeakerSvg(16);
            }
        }
    }

    currentSpeakingIndex = messageIndex;

    // Wait for voices to load if list is empty
    if (voiceList.length === 0) {
        await loadVoices();
    }

    // Clean text for better clarity (Remove markdown, stars, extra spaces)
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = textToSpeak;
    let cleanText = tempDiv.innerText || tempDiv.textContent;
    cleanText = cleanText
        .replace(/[*#_`]/g, '') // Remove markdown symbols
        .replace(/Copy|Retry|Speak|Share/g, "") // Remove button text
        .replace(/http\S+/g, "link") // Replace URLs with word "link"
        .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = THINKLY_DEFAULT_TTS_LANG;
    const bestVoice = getBestVoice();

    if (bestVoice) {
        utterance.voice = bestVoice;
        console.log("🔊 Speaking with:", bestVoice.name);
    }

    // Settings applied (Default rate 0.9 for better clarity)
    utterance.rate = (window.userSettings && window.userSettings.speed) ? window.userSettings.speed : 0.9;
    utterance.pitch = (window.userSettings && window.userSettings.pitch) ? window.userSettings.pitch : 1.0;

    // Button Animation (Visual Feedback) - Change to Pause Icon
    if (buttonElement) {
        buttonElement.style.color = '#2563eb'; // Blue Active Color
        buttonElement.classList.add('md:animate-pulse'); // Pulse animation
        buttonElement.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="6" y="4" width="4" height="16"></rect>
            <rect x="14" y="4" width="4" height="16"></rect>
        </svg>`; // Pause Icon

        utterance.onend = () => {
            currentSpeakingIndex = null;
            buttonElement.style.color = '';
            buttonElement.classList.remove('md:animate-pulse');
            buttonElement.innerHTML = thinklySpeakerSvg(16);
        };
        utterance.onerror = () => {
            currentSpeakingIndex = null;
            buttonElement.style.color = '';
            buttonElement.classList.remove('md:animate-pulse');
            buttonElement.innerHTML = thinklySpeakerSvg(16);
        };
    }

    synth.speak(utterance);
}

// 4. Connect to Buttons (Overrides both old and new chat systems)
// FIX: Enhanced TTS function that works reliably
window.speakTextFromChat = function (index) {
    // Get event and button
    const event = window.event;
    let button = event ? event.currentTarget : null;

    // अगर button नहीं मिला तो ID से find करें
    if (!button) {
        button = document.getElementById(`tts-btn-${index}`);
    }

    // Stop all propagation
    if (event) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    }

    let textToSpeak = '';

    // Method 1: Try from activeChatMessages array
    if (typeof window.activeChatMessages !== 'undefined' && window.activeChatMessages[index]) {
        const msg = window.activeChatMessages[index];
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = msg.text;
        textToSpeak = tempDiv.innerText || tempDiv.textContent;
    }
    // Method 2: Try from chatHistory array
    else if (typeof chatHistory !== 'undefined' && chatHistory[index]) {
        const msg = chatHistory[index];
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = msg.text;
        textToSpeak = tempDiv.innerText || tempDiv.textContent;
    }
    // Method 3: DOM fallback
    else if (button) {
        const messageContainer = button.closest('.chat-message');
        if (messageContainer) {
            const clone = messageContainer.cloneNode(true);
            const actions = clone.querySelectorAll('.chat-actions, .flex.gap-2');
            actions.forEach(a => a.remove());
            textToSpeak = clone.innerText || clone.textContent;
        }
    }

    // Speak if text found (messageIndex parameter add kiya)
    if (textToSpeak && textToSpeak.trim()) {
        console.log('🔊 Speaking:', textToSpeak.substring(0, 50));
        speakTheText(textToSpeak.trim(), button, index); // index parameter add kiya
    } else {
        console.warn('❌ No text found to speak at index:', index);
    }
};

// Legacy Support override
window.speakMessage = function (index) {
    window.speakTextFromChat(index);
};

// 5. Populate Settings Dropdown (Isse user 'Settings' me jakar voice change kar payega)
async function populateVoiceDropdown() {
    await loadVoices();
    const voiceSelect = document.getElementById('ai-voice-select'); // Your settings modal ID
    const sidebarSelect = document.getElementById('sidebar-voice-select'); // Sidebar ID

    if (!voiceSelect && !sidebarSelect) return;

    const createOptions = (select) => {
        if (!select) return;
        select.innerHTML = '';

        const defaultVoice = getThinklyDefaultVoiceName() || getBestVoice()?.name || voiceList[0]?.name || '';

        if (defaultVoice) {
            window.userSettings = {
                ...window.userSettings,
                voice: defaultVoice
            };
            localStorage.setItem('nex_user_settings', JSON.stringify(window.userSettings));
        }

        // Sort voices: hi-IN default first, then rest alphabetically
        const sortedVoices = [...voiceList].sort((a, b) => {
            if (a.name === defaultVoice) return -1;
            if (b.name === defaultVoice) return 1;
            return a.name.localeCompare(b.name);
        });

        sortedVoices.forEach(voice => {
            const option = document.createElement('option');
            option.value = voice.name;
            // Add star to default and Indian voices
            let label = voice.name;
            if (voice.name === defaultVoice) {
                label = `⭐ ${voice.name} (Default)`;
            } else if (voice.lang.includes('IN') || voice.name.includes('India')) {
                label = `🇮🇳 ${voice.name}`;
            }
            option.textContent = label;
            select.appendChild(option);
        });

        if (defaultVoice) {
            select.value = defaultVoice;
        }
    };

    createOptions(voiceSelect);
    createOptions(sidebarSelect);
}

// Initialize voices on load
document.addEventListener('DOMContentLoaded', () => {
    populateVoiceDropdown();
    // Chrome needs user interaction to load voices sometimes, so we listen to clicks too
    document.body.addEventListener('click', () => {
        if (voiceList.length === 0) populateVoiceDropdown();
    }, { once: true });
});

console.log("✅ Crystal Clear Indian TTS Engine Loaded");
