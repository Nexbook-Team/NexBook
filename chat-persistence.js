// === Block 34 ===
// --- 1. ACTION BUTTONS FIX (Copy & Retry) ---

// Copy Function
window.copyTextFromChat = function (index) {
    // Try to find message in active array or DOM
    let textToCopy = "";

    // Method 1: Array lookup (Most accurate)
    if (typeof activeChatMessages !== 'undefined' && activeChatMessages[index]) {
        textToCopy = activeChatMessages[index].text;
    }
    // Method 2: DOM lookup (Fallback)
    else {
        const messages = document.querySelectorAll('.ai-message');
        if (messages[index]) textToCopy = messages[index].innerText;
    }

    // Clean text (remove HTML tags if any)
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = textToCopy;
    const cleanText = tempDiv.innerText || tempDiv.textContent;

    if (cleanText) {
        navigator.clipboard.writeText(cleanText).then(() => {
            showToast("Message copied! 📋");
        }).catch(err => {
            console.error('Copy failed', err);
            showToast("Failed to copy", true);
        });
    }
};

// Retry Function
window.retryChatResponse = async function () {
    if (typeof activeChatMessages === 'undefined' || activeChatMessages.length === 0) return;

    // Remove last AI message (if error or incomplete)
    const lastMsg = activeChatMessages[activeChatMessages.length - 1];
    if (lastMsg.type === 'ai') {
        activeChatMessages.pop();
    }

    // Get the last user prompt
    const lastUserMsg = activeChatMessages[activeChatMessages.length - 1];
    if (lastUserMsg && lastUserMsg.type === 'user') {
        // Show thinking UI
        const output1 = document.getElementById('chatOutput');
        const output2 = document.getElementById('expandedChatOutput');

        // Remove last AI bubble from UI
        if (output1 && output1.lastChild.classList.contains('ai-message')) output1.removeChild(output1.lastChild);
        if (output2 && output2.lastChild.classList.contains('ai-message')) output2.removeChild(output2.lastChild);

        // Trigger Send logic again with the last text
        // We reuse handleSend but bypass the "add user message" part
        const thinkingHtml = '<span class="thinking-shine">Retrying...</span>';
        activeChatMessages.push({ type: 'ai', text: thinkingHtml, thinking: true });
        renderChatUI();

        try {
            const response = await fetchAIResponse(lastUserMsg.text);
            activeChatMessages.pop(); // Remove thinking

            // Markdown parsing if available
            const formattedResponse = typeof marked !== 'undefined' ? marked.parse(response) : response;
            activeChatMessages.push({ type: 'ai', text: formattedResponse });

            saveChatToStorage();
            renderChatUI();
        } catch (e) {
            activeChatMessages.pop();
            activeChatMessages.push({ type: 'ai', text: "Sorry, I couldn't regenerate that." });
            renderChatUI();
        }
    }
};

// --- 2. HISTORY GENERATION FIX ---

// Ensure we create a UNIQUE ID every time "New Chat" is clicked
window.startNewChat = function () {
    console.log("🔥 Starting Fresh Chat...");

    // Generate truly unique ID
    const newId = 'chat_' + Date.now() + '_' + Math.floor(Math.random() * 9999);

    // Reset Global Variables
    activeChatId = newId;
    activeChatMessages = []; // Empty array for new chat

    // Save ID to local storage so we know what's active
    localStorage.setItem('thinkly_active_id_v3', newId);

    // Save initial empty state to history list
    saveChatToStorage();

    // Clear UI
    const output1 = document.getElementById('chatOutput');
    const output2 = document.getElementById('expandedChatOutput');
    if (output1) output1.innerHTML = '';
    if (output2) output2.innerHTML = '';

    // Reset Inputs
    document.querySelectorAll('textarea').forEach(el => el.value = '');

    // Close sidebar if on mobile
    const sidebar = document.getElementById('thinklySidebar');
    if (sidebar) sidebar.style.transform = 'translateX(-100%)';
    const overlay = document.getElementById('thinklySidebarOverlay');
    if (overlay) overlay.classList.remove('visible');
};

// Fix Save Logic to create NEW entries instead of overwriting
function saveChatToStorage() {
    let allChats = JSON.parse(localStorage.getItem('thinkly_all_chats_v3')) || [];

    // Check if this ID exists
    const existingIndex = allChats.findIndex(c => c.id === activeChatId);

    // Determine Title
    let title = 'New Conversation';
    const firstUserMsg = activeChatMessages.find(m => m.type === 'user');
    if (firstUserMsg) {
        const div = document.createElement("div");
        div.innerHTML = firstUserMsg.text;
        let clean = div.innerText.replace(/\n/g, ' ').trim();
        title = clean.substring(0, 25) + (clean.length > 25 ? '...' : '');
    }

    const chatObj = {
        id: activeChatId,
        title: title,
        messages: activeChatMessages,
        timestamp: Date.now()
    };

    if (existingIndex > -1) {
        // Update existing
        allChats[existingIndex] = chatObj;
    } else {
        // Add new to TOP
        allChats.unshift(chatObj);
    }

    localStorage.setItem('thinkly_all_chats_v3', JSON.stringify(allChats));
    renderSidebarHistory(); // Update the visual list
}

// --- 3. 3-DOT MENU POSITIONING FIX (Dynamic Fixed Position) ---

// Global variable to track currently open menu
let currentOpenMenuId = null;

window.toggleChatMenu = function (chatId, event) {
    // Stop bubbling
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    // Close existing menu if open
    const existingMenu = document.getElementById('dynamic-chat-menu');
    if (existingMenu) existingMenu.remove();

    if (currentOpenMenuId === chatId) {
        currentOpenMenuId = null;
        return; // Just close if clicking same button
    }

    currentOpenMenuId = chatId;

    // Get button position
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();

    // Create Menu Element dynamically attached to BODY (so it floats over everything)
    const menu = document.createElement('div');
    menu.id = 'dynamic-chat-menu';
    menu.className = 'fixed bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-[99999999] animate-scale-in';

    // Position it right below the button, aligned to right
    menu.style.top = `${rect.bottom + 5}px`;
    menu.style.left = `${rect.right - 140}px`; // Shift left to align
    menu.style.width = '140px';

    menu.innerHTML = `
    <button onclick="renameChat('${chatId}')" class="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm font-medium text-gray-700 flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Rename
    </button>
    <button onclick="deleteSingleChat('${chatId}')" class="w-full text-left px-4 py-2 hover:bg-red-50 text-sm font-medium text-red-600 flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg> Delete
    </button>
`;

    document.body.appendChild(menu);

    // Click outside to close
    setTimeout(() => {
        document.addEventListener('click', closeDynamicMenu);
    }, 0);
};

function closeDynamicMenu(e) {
    const menu = document.getElementById('dynamic-chat-menu');
    if (menu && !menu.contains(e.target)) {
        menu.remove();
        currentOpenMenuId = null;
        document.removeEventListener('click', closeDynamicMenu);
    }
}

// Override Render History to attach new menu logic
const oldRenderHistory = window.renderSidebarHistory;
window.renderSidebarHistory = function () {
    const list = document.getElementById('thinklyHistoryContainer');
    if (!list) return;

    const allChats = JSON.parse(localStorage.getItem('thinkly_all_chats_v3')) || [];
    list.innerHTML = '';

    if (allChats.length === 0) {
        list.innerHTML = '<p class="text-center text-gray-400 text-xs py-4">No history yet</p>';
        return;
    }

    allChats.forEach(chat => {
        const isActive = chat.id === activeChatId;
        const item = document.createElement('div');
        // Added 'relative' and 'group' for hover effects
        item.className = 'group relative p-3 rounded-lg cursor-pointer text-sm border mb-2 transition-all flex justify-between items-center';
        item.style.cssText = isActive
            ? 'background:rgba(212,160,23,0.15);border-color:rgba(212,160,23,0.25);'
            : 'background:rgba(212,160,23,0.06);border-color:rgba(212,160,23,0.1);';

        item.innerHTML = `
        <div class="flex-1 min-w-0" onclick="window.loadChatById('${chat.id}')">
            <div class="font-semibold truncate pr-2" style="color:#5a4a28;">${chat.title}</div>
            <div class="text-[10px] mt-0.5" style="color:#b8943e;">${new Date(chat.timestamp).toLocaleDateString()}</div>
        </div>
        <button onclick="window.toggleChatMenu('${chat.id}', event)" class="p-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100 ${isActive ? 'opacity-100' : ''}" style="color:#8b7355;">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
        </button>
    `;
        list.appendChild(item);
    });
}

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    renderSidebarHistory();
});

console.log("✅ Final Fixes Loaded: Buttons, History, Menu");

// === Block 35 ===
// --- GLOBAL VARIABLES ---
window.activeChatId = null; // Always start fresh - no auto-load from storage
window.activeChatMessages = []; // Current session messages - always empty on load
const STORAGE_KEY = 'thinkly_all_chats_v3';
const ACTIVE_KEY = 'thinkly_active_id_v3';

// --- 1. INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // FIX: Always start a fresh chat on page load
    // Old chats are preserved in history but NOT auto-loaded
    startNewChat();
    renderSidebarHistory();
});

// --- 2. NEW CHAT (Fix for "Old messages showing up") ---
window.startNewChat = function () {
    console.log("🔥 Starting Fresh Chat...");

    // 1. Generate New ID
    const newId = 'chat_' + Date.now() + '_' + Math.floor(Math.random() * 9999);

    // 2. CLEAR EVERYTHING
    window.activeChatId = newId;
    window.activeChatMessages = []; // Empty array specifically for NEW chat

    // 3. Clear UI immediately
    document.getElementById('chatOutput').innerHTML = '';
    document.getElementById('expandedChatOutput').innerHTML = '';
    document.querySelectorAll('textarea').forEach(el => el.value = '');

    // 4. Update Storage
    localStorage.setItem(ACTIVE_KEY, newId);
    saveChatToStorage(); // Save empty state

    // 5. Close sidebar (Mobile)
    const sidebar = document.getElementById('thinklySidebar');
    if (sidebar) sidebar.style.transform = 'translateX(-100%)';
    document.getElementById('thinklySidebarOverlay')?.classList.remove('visible');
};

// --- 3. LOAD CHAT (Fix for "History click not working") ---
window.loadChatById = function (id) {
    const allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const chat = allChats.find(c => c.id === id);

    if (chat) {
        window.activeChatId = chat.id;
        window.activeChatMessages = chat.messages || []; // Load specific messages
        localStorage.setItem(ACTIVE_KEY, chat.id);

        // Render specific messages
        renderChatUI();

        // Close sidebar
        const sidebar = document.getElementById('thinklySidebar');
        if (sidebar) sidebar.style.transform = 'translateX(-100%)';
        document.getElementById('thinklySidebarOverlay')?.classList.remove('visible');
    }
};

// --- 4. RENDER UI ---
// --- RENDER UI (Gemini Style: Icons Below Bubble) ---
// --- RENDER UI (Final Gemini Style: Icons Outside & Below) ---
// --- RENDER UI (Gemini Style: Icons Outside & Below) ---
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
        if (msg.type === 'user' || msg.thinking) {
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
            <button id="user-copy-btn-${index}" onclick="window.copyTextFromChat(${index}, 'user')" class="hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-all active:scale-90">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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

// --- 5. ACTION BUTTONS FIX ---
// --- UPDATED: Copy Function with Animation (Third Instance) ---
// --- COPY FUNCTION WITH ANIMATION ---
window.copyTextFromChat = function (index, type = 'ai') {
    // Prevent default behavior
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const msg = window.activeChatMessages[index];
    if (!msg || !msg.text) {
        console.warn('No message found at index:', index);
        return;
    }

    // टेक्स्ट साफ करें
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = msg.text;
    let text = (tempDiv.innerText || tempDiv.textContent).trim();

    // Clean up AI messages
    if (type === 'ai') {
        text = text.replace('Creating image...', '').trim();
    }

    if (!text) {
        console.warn('No text to copy');
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        // सही बटन ढूँढें (User या AI)
        const btnId = type === 'user' ? `user-copy-btn-${index}` : `ai-copy-btn-${index}`;
        const button = document.getElementById(btnId);

        if (button) {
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
        }

        if (typeof showToast === 'function') {
            showToast('✅ Copied to clipboard!');
        }
        console.log("Copied!");
    }).catch(err => {
        console.error('Copy failed:', err);
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        if (typeof showToast === 'function') {
            showToast('✅ Copied to clipboard!');
        }
    });
};

window.shareTextFromChat = function (index) {
    // Prevent default behavior
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const msg = window.activeChatMessages[index];
    if (!msg) {
        console.warn('No message found at index:', index);
        return;
    }

    // Remove HTML for clean share
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = msg.text;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';

    // Simple share - Just text and link
    const shareText = `${textContent}\n\n🌐 nexbookai.com`;

    if (navigator.share) {
        // Use Web Share API if available
        navigator.share({
            title: '🎓STUDENTS – THIS IS FOR YOU 🔥',
            text: shareText,
            url: 'https://nexbookai.com'
        }).then(() => {
            if (typeof showToast === 'function') {
                showToast('✅ Shared successfully!');
            }
        }).catch(err => {
            if (err.name !== 'AbortError') {
                console.log('Share cancelled or failed:', err);
            }
        });
    } else {
        // Fallback: Copy to clipboard
        const textarea = document.createElement('textarea');
        textarea.value = shareText;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        if (typeof showToast === 'function') {
            showToast('✅ Copied for sharing!');
        }
    }
};

window.retryChatResponse = async function () {
    // Prevent default behavior
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (!window.activeChatMessages || window.activeChatMessages.length === 0) return;

    // Remove last AI message
    if (window.activeChatMessages[window.activeChatMessages.length - 1].type === 'ai') {
        window.activeChatMessages.pop();
    }

    // Get last user message
    const lastUserMsg = window.activeChatMessages[window.activeChatMessages.length - 1];
    if (lastUserMsg && lastUserMsg.type === 'user') {
        // Re-trigger AI
        window.activeChatMessages.push({ type: 'ai', text: '<span class="thinking-shine">Thinking...</span>', thinking: true });
        renderChatUI();

        try {
            // Call the AI response function that exists in your codebase
            const input = document.getElementById('expandedSearchInput');
            const btn = document.querySelector('#expandedSendBtn');
            if (typeof handleSend === 'function') {
                // Simulate re-sending the last message
                window.activeChatMessages.pop(); // Remove thinking indicator
                if (input) input.value = lastUserMsg.text;
                setTimeout(() => {
                    if (btn) btn.click();
                }, 100);
            }
        } catch (err) {
            console.error('Retry failed:', err);
            window.activeChatMessages.pop();
            window.activeChatMessages.push({ type: 'ai', text: 'Failed to retry. Please try again.' });
            renderChatUI();
        }
    }
};



window.toggleChatMenu = function (chatId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    // Close if already open
    const existing = document.getElementById('floating-chat-menu');
    if (existing) existing.remove();

    if (currentOpenMenuId === chatId) {
        currentOpenMenuId = null;
        return;
    }

    currentOpenMenuId = chatId;

    // Calculate Position
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();

    const menu = document.createElement('div');
    menu.id = 'floating-chat-menu';
    // 🔥 Critical Z-Index Fix: 2147483648 is > Thinkly AI (2147483647)
    menu.style.cssText = `
    position: fixed;
    top: ${rect.bottom + 5}px;
    left: ${rect.right - 140}px;
    width: 140px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.2);
    border: 1px solid #e5e5e5;
    z-index: 2147483648; 
    overflow: hidden;
    animation: scaleIn 0.2s ease;
`;

    menu.innerHTML = `
    <button onclick="renameChat('${chatId}')" class="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm font-medium text-gray-700 flex items-center gap-2">
        ✏️ Rename
    </button>
    <button onclick="deleteSingleChat('${chatId}')" class="w-full text-left px-4 py-3 hover:bg-red-50 text-sm font-medium text-red-600 flex items-center gap-2 border-t">
        🗑️ Delete
    </button>
`;

    document.body.appendChild(menu);

    // Close on outside click
    setTimeout(() => {
        document.addEventListener('click', closeFloatingMenu);
    }, 0);
};

function closeFloatingMenu(e) {
    const menu = document.getElementById('floating-chat-menu');
    if (menu && !menu.contains(e.target)) {
        menu.remove();
        currentOpenMenuId = null;
        document.removeEventListener('click', closeFloatingMenu);
    }
}

// --- 7. SIDEBAR & STORAGE HELPERS ---
function saveChatToStorage() {
    const allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const existingIndex = allChats.findIndex(c => c.id === window.activeChatId);

    // Generate Title if needed
    let title = 'New Conversation';
    const firstMsg = window.activeChatMessages.find(m => m.type === 'user');
    if (firstMsg) {
        const div = document.createElement('div');
        div.innerHTML = firstMsg.text;
        title = div.innerText.substring(0, 30) || 'Conversation';
    }

    const chatObj = {
        id: window.activeChatId,
        title: title,
        messages: window.activeChatMessages,
        timestamp: Date.now()
    };

    if (existingIndex > -1) {
        allChats[existingIndex] = chatObj;
    } else {
        allChats.unshift(chatObj);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(allChats));
    renderSidebarHistory();
}

window.renderSidebarHistory = function () {
    const list = document.getElementById('thinklyHistoryContainer');
    if (!list) return;

    const allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    list.innerHTML = '';

    if (allChats.length === 0) {
        list.innerHTML = '<div class="text-center text-gray-400 text-xs py-4">No history yet</div>';
        return;
    }

    allChats.forEach(chat => {
        const isActive = chat.id === window.activeChatId;
        const el = document.createElement('div');
        el.className = 'group relative p-3 rounded-xl cursor-pointer mb-2 transition-all';
        el.style.cssText = isActive
            ? 'background:rgba(212,160,23,0.15);border:1px solid rgba(212,160,23,0.25);'
            : 'background:rgba(212,160,23,0.06);border:1px solid rgba(212,160,23,0.1);';
        el.innerHTML = `
        <div onclick="window.loadChatById('${chat.id}')">
            <div class="font-semibold text-sm truncate pr-6" style="color:#5a4a28;">${chat.title}</div>
            <div class="text-[10px] mt-1" style="color:#b8943e;">${new Date(chat.timestamp).toLocaleDateString()}</div>
        </div>
        <button onclick="window.toggleChatMenu('${chat.id}', event)" class="absolute right-2 top-3 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style="color:#8b7355;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
        </button>
    `;
        list.appendChild(el);
    });
};

// Rename & Delete Placeholders
window.renameChat = function (id) {
    const newTitle = prompt("Enter new name:");
    if (newTitle) {
        let allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        const chat = allChats.find(c => c.id === id);
        if (chat) {
            chat.title = newTitle;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(allChats));
            renderSidebarHistory();
        }
    }
    document.getElementById('floating-chat-menu')?.remove();
};

window.deleteSingleChat = function (id) {
    if (confirm("Delete this chat?")) {
        let allChats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        const newChats = allChats.filter(c => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newChats));
        if (window.activeChatId === id) startNewChat();
        else renderSidebarHistory();
    }
    document.getElementById('floating-chat-menu')?.remove();
};

console.log("✅ All-in-One Final Fix Loaded");

// === Block 36 ===
// --- AI API FIXES ---

// 1. Image Generation Fix - Store the original send handler if not already stored
if (!window.originalHandleSendStored) {
    window.originalHandleSendStored = true;

    // Get reference to the original send button logic
    const expandedSendBtn = document.getElementById('expandedSendBtn');
    if (expandedSendBtn && expandedSendBtn.onclick) {
        window.originalExpandedSendLogic = expandedSendBtn.onclick;
    }
}

// 2. Override handleExpandedImageGeneration to ensure it works properly
window.handleExpandedImageGeneration = function () {
    window.expandedImageGenerationMode = true;

    // UI Feedback
    const container = document.getElementById('expandedImageChipsContainer');
    if (container) {
        container.style.display = 'flex';
        container.innerHTML = `
    <div class="image-chip-ios" style="background:#e0f2fe; color:#0284c7; border:1px solid #bae6fd; padding: 8px 12px; border-radius: 8px; display: flex; align-items: center; gap: 8px;">
        <span>✨ Image Gen Active</span>
    </div>
`;
    }

    const input = document.getElementById('expandedSearchInput');
    if (input) {
        input.placeholder = "Describe image (e.g. 'Cyberpunk City')...";
        input.focus();
    }
};

// 3. Image Lightbox Function (if not already defined)
if (typeof window.openImageLightbox !== 'function') {
    window.openImageLightbox = function (url) {
        const lightbox = document.createElement('div');
        lightbox.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.95); z-index:999999; display:flex; align-items:center; justify-content:center; cursor:pointer;';
        lightbox.innerHTML = `<img src="${url}" style="max-width:90%; max-height:90%; object-fit:contain; border-radius:12px; box-shadow:0 20px 60px rgba(0,0,0,0.5);">`;
        lightbox.onclick = () => lightbox.remove();
        document.body.appendChild(lightbox);
    };
}

// Event delegation for image loading and clicks to prevent flicker
document.addEventListener('DOMContentLoaded', () => {
    const chatContainer = document.getElementById('chatOutput');
    const expandedChatContainer = document.getElementById('expandedChatOutput');

    [chatContainer, expandedChatContainer].forEach(container => {
        if (!container) return;

        // Image load handler with MutationObserver to prevent flicker
        const observer = new MutationObserver(() => {
            container.querySelectorAll('.image-gen-card img[data-url]').forEach(img => {
                if (img.complete && !img.classList.contains('loaded')) {
                    img.classList.add('loaded');
                    img.style.opacity = '1';
                    const loaderId = img.getAttribute('data-id');
                    const loader = document.getElementById('loader-' + loaderId);
                    if (loader) loader.style.display = 'none';
                    const btn = img.nextElementSibling;
                    if (btn && btn.classList.contains('download-btn')) {
                        btn.style.display = 'flex';
                        // Ensure button has required attributes
                        if (!btn.getAttribute('data-url')) {
                            btn.setAttribute('data-url', img.getAttribute('data-url'));
                        }
                        if (!btn.getAttribute('data-id')) {
                            btn.setAttribute('data-id', img.getAttribute('data-id'));
                        }
                        console.log('Download button shown:', {
                            url: btn.getAttribute('data-url'),
                            id: btn.getAttribute('data-id')
                        });
                    }
                } else if (!img.complete) {
                    img.onload = function () {
                        this.classList.add('loaded');
                        this.style.opacity = '1';
                        const loaderId = this.getAttribute('data-id');
                        const loader = document.getElementById('loader-' + loaderId);
                        if (loader) loader.style.display = 'none';
                        const btn = this.nextElementSibling;
                        if (btn && btn.classList.contains('download-btn')) {
                            btn.style.display = 'flex';
                            // Ensure button has required attributes
                            if (!btn.getAttribute('data-url')) {
                                btn.setAttribute('data-url', this.getAttribute('data-url'));
                            }
                            if (!btn.getAttribute('data-id')) {
                                btn.setAttribute('data-id', this.getAttribute('data-id'));
                            }
                            console.log('Download button shown on image load:', {
                                url: btn.getAttribute('data-url'),
                                id: btn.getAttribute('data-id')
                            });
                        }
                    };
                }
            });
        });

        observer.observe(container, { childList: true, subtree: true });

        // Click delegation for image and download button
        container.addEventListener('click', (e) => {
            // Check if click is on download button or its children (SVG, path, etc.)
            const btn = e.target.closest('.download-btn');

            if (btn) {
                e.preventDefault(); // ✅ Real event object
                e.stopPropagation();

                const imageUrl = btn.getAttribute('data-url');
                if (!imageUrl) {
                    console.error('No URL found on button');
                    return;
                }

                console.log('Download button clicked:', imageUrl);

                // Call download function with button and URL
                if (window.downloadGeneratedImage) {
                    window.downloadGeneratedImage(btn, imageUrl);
                }
                return;
            }

            // Only process image click if download button was NOT clicked
            const img = e.target.closest('.image-gen-card img');
            if (img && img.classList.contains('loaded')) {
                const url = img.getAttribute('data-url');
                if (url) window.openImageLightbox(url);
            }
        });
    });
});
