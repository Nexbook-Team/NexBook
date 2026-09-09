// === Block 10 ===

// 🔥 FIRESTORE DATA STORES
let firestoreFreeBooks = []; // Books from Firestore
let unsubscribeFreeBooks = null;
let unsubscribeLeaderboard = null;

// 🔥 FIRESTORE INITIALIZATION: Set up real-time listeners
function initializeFirestoreListeners() {
    console.log('🔥 Initializing Firestore listeners...');

    // 1. Listen to Free Books collection
    unsubscribeFreeBooks = db.collection('freeBooks')
        .onSnapshot((snapshot) => {
            firestoreFreeBooks = [];
            snapshot.forEach((doc) => {
                firestoreFreeBooks.push({
                    id: doc.id,
                    ...doc.data(),
                    isFirestore: true // Mark as Firestore book
                });
            });
            console.log(`✅ Loaded ${firestoreFreeBooks.length} books from Firestore`);

            // Trigger UI update if free books modal is open
            const freeBookList = document.getElementById('free-book-list');
            if (freeBookList && freeBookList.innerHTML) {
                renderFreeBooksUI(); // Re-render if modal is open
            }
        }, (error) => {
            console.error('❌ Error listening to freeBooks:', error);
        });

    // 2. Listen to Users collection for Leaderboard (ordered by points)
    unsubscribeLeaderboard = db.collection('users')
        .orderBy('points', 'desc')
        .limit(20) // Top 20 users
        .onSnapshot((snapshot) => {
            const firestoreUsers = [];
            snapshot.forEach((doc, index) => {
                const data = doc.data();
                firestoreUsers.push({
                    rank: index + 1,
                    name: data.displayName || data.name || 'Anonymous',
                    points: data.points || 0,
                    college: data.college || '',
                    avatar: data.photoURL || data.avatar || `https://placehold.co/40x40?text=${(data.displayName || 'U').charAt(0)}`,
                    booksCount: data.booksCount || 0,
                    userId: doc.id
                });
            });

            if (firestoreUsers.length > 0) {
                topSellers = firestoreUsers;
                console.log(`✅ Loaded ${topSellers.length} users for leaderboard from Firestore`);
                // Trigger leaderboard UI update if needed
                updateLeaderboardUI();
            }
        }, (error) => {
            console.error('❌ Error listening to users:', error);
        });
}

// Helper function to merge hardcoded + Firestore books
function getMergedFreeBooks() {
    return [...freeBooksAvailable, ...firestoreFreeBooks];
}

// Helper function to update leaderboard UI
function updateLeaderboardUI() {
    // Note: The leaderboard HTML is currently static in the page
    // The topSellers array is updated from Firestore but the UI isn't dynamically rendered
    // To fully implement dynamic leaderboard, you would need to:
    // 1. Create a renderLeaderboardHTML function
    // 2. Call it when topSellers updates
    // 3. Replace the static HTML in #leaderboard-container-donors
    console.log('📊 Leaderboard data updated:', topSellers.length, 'users');
}

// Helper function to re-render free books when Firestore data changes
function renderFreeBooksUI() {
    const freeBookList = document.getElementById('free-book-list');
    if (!freeBookList) return;

    const allBooks = getMergedFreeBooks();
    freeBookList.innerHTML = allBooks.map(book => {
        const claimButtonHTML = book.claimed
            ? `<button class="bg-gray-200 text-gray-500 font-semibold py-2 px-4 rounded-lg cursor-not-allowed" disabled>Booked</button>`
            : `<button class="claim-free-book-btn bg-green-100 text-green-800 hover:bg-green-200 font-semibold py-2 px-4 rounded-lg button-animation" data-is-firestore="${book.isFirestore || false}">Claim</button>`;
        const swapLabelHTML = book.isSwap
            ? `<span class="text-xs font-semibold text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full inline-block mt-1">Swap</span>`
            : '';

        return `
        <div class="bg-white rounded-xl shadow-sm overflow-hidden border flex justify-between items-center p-4" data-book-id="${book.id}">
            <div>
                <h4 class="font-bold text-md">${book.title}</h4>
                <p class="text-gray-600 text-sm">by ${book.author}</p>
                ${swapLabelHTML}
            </div>
            <div class="flex items-center gap-2">
                ${claimButtonHTML}
            </div>
        </div>`;
    }).join('');

    // Re-attach event listeners
    document.querySelectorAll('.claim-free-book-btn').forEach(btn => {
        btn.addEventListener('click', preventDoubleClick(function (e) {
            const bookId = e.target.closest('[data-book-id]').dataset.bookId;
            const allBooks = getMergedFreeBooks();
            const book = allBooks.find(b => b.id === bookId);
            if (book) {
                renderFreeBookModal('grab', book);
            }
        }));
    });
}

// Initialize Firestore listeners on page load
if (typeof db !== 'undefined') {
    initializeFirestoreListeners();
}


// --- STATE MANAGEMENT ---
let courseModalState = { major: null, group: null, subject: null, courseType: null, year: null, semester: null, step: 'majors', filters: { condition: 'All' } };
let sellFlowState = {};
let studyMaterialFlowState = {};

// --- UNIVERSAL SCROLL LOCK for Study Modals ---
// Using global helpers for consistency
function lockScroll() {
    openModalWithFreeze();
}

function unlockScroll() {
    closeModalWithRestore();
}

// --- UNIFIED MODAL MANAGER (FIXED: No Jumps & Multi-Modal Support) ---
const LAZY_MODAL_FRAGMENT_URL = './modals/lazy-modals.html';
const LAZY_MODAL_IDS = new Set([
    'syllabusModal',
    'pyqModal',
    'invoiceModal',
    'founderMessageModal',
    'settingsModal',
    'joinUsModal',
    'profile-modal-nexbook',
    'profile-modal-NEXBOOK'
]);

let lazyModalDocPromise = null;

async function loadLazyModalDocument() {
    if (!lazyModalDocPromise) {
        lazyModalDocPromise = fetch(LAZY_MODAL_FRAGMENT_URL)
            .then((response) => {
                if (!response.ok) throw new Error(`Failed to fetch ${LAZY_MODAL_FRAGMENT_URL}`);
                return response.text();
            })
            .then((html) => {
                const parser = new DOMParser();
                return parser.parseFromString(html, 'text/html');
            });
    }
    return lazyModalDocPromise;
}

async function ensureLazyModalLoaded(modalId) {
    const existing = document.getElementById(modalId);
    if (existing) return existing;
    if (!LAZY_MODAL_IDS.has(modalId)) return null;

    try {
        const doc = await loadLazyModalDocument();
        const source = doc.getElementById(modalId);
        if (!source) {
            console.warn(`Lazy modal not found in fragment: ${modalId}`);
            return null;
        }

        const clone = source.cloneNode(true);
        document.body.appendChild(clone);
        return document.getElementById(modalId);
    } catch (error) {
        console.error('Failed to lazy-load modal:', modalId, error);
        return null;
    }
}

const ModalManager = {
    modals: {},
    currentOpenModal: null,
    previousModal: null, // Track previous modal for nested opening

    registerModal(modal) {
        if (!modal || !modal.id || this.modals[modal.id]) return;

        const modalId = modal.id;
        this.modals[modalId] = modal;
        console.log('✅ Modal Registered:', modalId);

        // Close on backdrop click (Except for nested modals like PickupBuddy)
        modal.querySelector('.modal-backdrop')?.addEventListener('click', () => {
            if (this.currentOpenModal === modalId) {
                if (modalId === 'pickupBuddyModal') {
                    this.closeUI(modalId);
                } else {
                    history.back();
                }
            }
        });

        // Close on button click (X buttons)
        modal.addEventListener('click', (e) => {
            if (e.target.closest('[id^="close"]')) {
                if (modalId === 'joinUsModal') { // Special case for the "Join Us" button
                    this.closeUI(modalId);
                    this.open('joinUsModal');
                    return;
                }
                if (modalId === 'pickupBuddyModal') {
                    this.closeUI(modalId);
                } else if (this.currentOpenModal === modalId) {
                    history.back();
                }
            }
        });
    },

    init() {
        // 1. Setup Modals
        document.querySelectorAll('.modal-overlay').forEach((modal) => {
            this.registerModal(modal);
        });

        // 2. Close with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentOpenModal) {
                // Handle nested close properly
                if (this.currentOpenModal === 'pickupBuddyModal') {
                    this.closeUI('pickupBuddyModal');
                } else {
                    history.back();
                }
            }
        });

        // 3. Handle Phone Back Button
        window.addEventListener('popstate', (event) => {
            if (window.__thinklyAnalyzerSheetOpen || window.__thinklyAnalyzerSheet?.isOpen?.()) {
                event.preventDefault();
                event.stopImmediatePropagation();
                window.__thinklyAnalyzerSheet.close({ fromHistory: true });
                return;
            }

            const expandedView = document.getElementById('expandedView');
            if (expandedView && expandedView.classList.contains('visible')) {
                // Close Thinkly AI chat on back button press
                const closeBtn = document.getElementById('closeButton');
                if (closeBtn) {
                    closeBtn.click();
                } else if (typeof window.closeChat === 'function') {
                    window.closeChat();
                }
                // Re-push home state so the next back press doesn't close the PWA
                history.pushState({ home: true }, '', window.location.pathname);
                return;
            }

            if (this.currentOpenModal) {
                this.closeUI(this.currentOpenModal);
                // If we went back from a main modal, ensure scroll is unlocked
                if (!this.previousModal) {
                    history.pushState({ home: true }, '', window.location.pathname);
                }
                event.preventDefault();
                return;
            }

            if (!event.state || !event.state.home) {
                history.pushState({ home: true }, '', window.location.pathname);
                event.preventDefault();
            }
        });
    },

    async open(modalId) {
        if (!this.modals[modalId] && LAZY_MODAL_IDS.has(modalId)) {
            const lazyModal = await ensureLazyModalLoaded(modalId);
            if (lazyModal && lazyModal.classList.contains('modal-overlay')) {
                this.registerModal(lazyModal);
                if (modalId === 'syllabusModal') renderSyllabusModal();
                if (modalId === 'pyqModal') renderPyqModal();
            }
        }

        const modal = this.modals[modalId];
        if (!modal || modal.classList.contains('is-visible')) return;

        console.log('🔓 Opening Modal:', modalId);

        // A. Thinkly AI Logic
        const thinklyExpandedView = document.getElementById('expandedView');
        if (thinklyExpandedView && thinklyExpandedView.classList.contains('visible')) {
            document.getElementById('closeButton')?.click();
        }

        // B. Handle Nested Modals (Fix for Pickup Buddy closing form)
        const DASH_CHILDREN = new Set(['myOrdersModal', 'myBackpackModal', 'editProfileModal', 'settingsModal', 'feedbackModal', 'joinUsModal']);
        const isNested = (
            modalId === 'pickupBuddyModal' ||
            modalId === 'confirmActionModal' ||
            (DASH_CHILDREN.has(modalId) && this.currentOpenModal === 'profileDashboardModal')
        );

        if (this.currentOpenModal && !isNested) {
            this.closeUI(this.currentOpenModal); // Close old one if it's a main modal switch
        } else if (isNested && this.currentOpenModal) {
            // Keep track of parent modal but don't close it
            this.previousModal = this.currentOpenModal;
            // Ensure the new modal is on top using z-index
            modal.style.zIndex = '100010';
        }

        // C. FIX: Lock Scroll for ALL modals (Stops "Uper Khasakna" / Jumping)
        // We only lock if not already locked (to prevent double locking)
        if (!document.body.classList.contains('modal-open')) {
            lockScroll();
            document.body.classList.add('modal-open');
        }

        // D. Show UI
        modal.classList.add('is-visible');
        modal.setAttribute('aria-hidden', 'false');
        this.currentOpenModal = modalId;

        // E. History State (Skip for nested to keep back button logic simple)
        if (!isNested) {
            history.pushState({ modal: modalId }, '', window.location.pathname + window.location.search);
        }
    },

    closeUI(modalId) {
        const modal = this.modals[modalId];
        if (!modal) return;

        modal.classList.remove('is-visible');
        modal.setAttribute('aria-hidden', 'true');

        // Logic for Nested Modals
        const DASH_CHILDREN_CLOSE = new Set(['myOrdersModal', 'myBackpackModal', 'editProfileModal', 'settingsModal', 'feedbackModal', 'joinUsModal']);
        if (modalId === 'pickupBuddyModal' || modalId === 'confirmActionModal' || DASH_CHILDREN_CLOSE.has(modalId)) {
            // If we closed a nested modal, restore the previous one as "current"
            if (this.previousModal) {
                this.currentOpenModal = this.previousModal;
                this.previousModal = null;
                // DO NOT unlock scroll yet, because parent modal is still open
                return;
            }
        }

        // Unlock scroll only if we are closing the last modal
        unlockScroll();
        this.currentOpenModal = null;

        // 🔥 FIX: Reset hamburger icon when closing profile dashboard modal
        if (modalId === 'profileDashboardModal') {
            const hamburgerBtn = document.getElementById('hamburgerBtn');
            const hamburgerBtnMobile = document.getElementById('hamburgerBtnMobile');
            if (hamburgerBtn) hamburgerBtn.classList.remove('active');
            if (hamburgerBtnMobile) hamburgerBtnMobile.classList.remove('active');
        }

        setTimeout(() => {
            if (!document.querySelector('.modal-overlay.is-visible')) {
                document.body.classList.remove('modal-open');
            }
        }, 400);
    },

    close(modalId) {
        if (this.currentOpenModal === modalId) {
            // Manual close logic
            if (modalId === 'pickupBuddyModal') {
                this.closeUI(modalId);
            } else {
                history.back();
            }
        }
    }
};
window.ModalManager = ModalManager; // Make it globally accessible

// --- DOM ELEMENTS ---
const courseSelectionContainer = document.getElementById('course-selection-container');
const modalContainer = document.getElementById('modalContainer');
const aiModal = document.getElementById('aiModal');
const checkoutModal = document.getElementById('checkoutModal');
const checkoutModalContent = document.getElementById('checkoutModalContent');
const requestModal = document.getElementById('requestModal');
const syllabusModal = document.getElementById('syllabusModal');
const syllabusContent = document.getElementById('syllabusContent');
const pyqContent = document.getElementById('pyqContent');
const practicalsContent = document.getElementById('practicalsContent');
const assignmentsContent = document.getElementById('assignmentsContent');
const notesContent = document.getElementById('notesContent');
const timeTableModal = document.getElementById('timeTableModal');
const itemSelectionModal = document.getElementById('itemSelectionModal');
const itemSelectionContent = document.getElementById('itemSelectionContent');
const sellBookModal = document.getElementById('sellBookModal');
const sellBookModalContent = document.getElementById('sellBookModalContent');
const freeBookModal = document.getElementById('freeBookModal');
const freeBookModalContent = document.getElementById('freeBookModalContent');
const courseModal = document.getElementById('courseModal');
const courseModalContent = document.getElementById('courseModalContent');
const toast = document.getElementById('toast');
const leaderboardContainer = document.getElementById('leaderboard-container');
const pickupBuddyModal = document.getElementById('pickupBuddyModal');
const myBackpackModal = document.getElementById('myBackpackModal');
const myOrdersModal = document.getElementById('myOrdersModal');
const myBackpackContent = document.getElementById('myBackpackContent');
const myOrdersContent = document.getElementById('myOrdersContent');

// ============================================================================
// ============================================================================
// CHAT HISTORY — CLEAN REBUILD (ChatGPT-style)
// ============================================================================

/** Active messages for current chat */
let chatHistory = [];
/** ID of currently loaded chat */
let currentChatId = null;

// Expose chatHistory to window so legacy wrappers (expanded view, retries) read the live array
Object.defineProperty(window, 'chatHistory', {
    get: () => chatHistory,
    set: (value) => { chatHistory = Array.isArray(value) ? value : []; }
});

const CHATS_STORAGE_KEY = 'NEXBOOK_thinkly_chats';
const ACTIVE_CHAT_KEY = 'NEXBOOK_active_chat';

// Configure marked.js
function configureMarked() {
    if (typeof marked !== 'undefined') {
        marked.use({ gfm: true, breaks: true });
    }
}
configureMarked();
window.addEventListener('load', configureMarked);

/* ── internal helpers ─────────────────────────────────────── */
function _getAllChats() {
    try { return JSON.parse(localStorage.getItem(CHATS_STORAGE_KEY)) || []; }
    catch (e) { return []; }
}
function _saveAllChats(chats) {
    localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
}
function _makeTitle(messages) {
    const first = messages.find(m => m.type === 'user');
    if (!first) return 'New Chat';
    const tmp = document.createElement('div');
    tmp.innerHTML = first.text || '';
    const txt = (tmp.textContent || tmp.innerText || '').trim().replace(/\s+/g, ' ');
    if (!txt) return 'New Chat';
    const words = txt.split(' ');
    return words.slice(0, 7).join(' ') + (words.length > 7 ? '…' : '');
}

/* ── saveChatHistory ───────────────────────────────────────── */
function saveChatHistory() {
    if (chatHistory.length === 0) return;
    const allChats = _getAllChats();
    const title = _makeTitle(chatHistory);
    const now = Date.now();

    if (currentChatId) {
        const idx = allChats.findIndex(c => c.id == currentChatId);
        if (idx > -1) {
            allChats[idx].messages = chatHistory;
            allChats[idx].updatedAt = now;
            if (!allChats[idx].title || allChats[idx].title === 'New Chat' || allChats[idx].title === 'New Conversation') {
                allChats[idx].title = title;
            }
        } else {
            allChats.unshift({
                id: currentChatId, title, messages: chatHistory,
                createdAt: now, updatedAt: now, pinned: false
            });
        }
    } else {
        currentChatId = 'chat_' + now + '_' + Math.floor(Math.random() * 99999);
        allChats.unshift({
            id: currentChatId, title, messages: chatHistory,
            createdAt: now, updatedAt: now, pinned: false
        });
        localStorage.setItem(ACTIVE_CHAT_KEY, currentChatId);
    }
    _saveAllChats(allChats);
    if (window.renderThinklyHistory) window.renderThinklyHistory();
}

/* ── renderThinklyHistory ──────────────────────────────────── */
window.renderThinklyHistory = function () {
    const container = document.getElementById('thinklyHistoryContainer');
    if (!container) return;

    const allChats = _getAllChats();
    container.innerHTML = '';

    if (allChats.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-400 text-sm py-6 italic px-3">No chats yet.<br>Start a conversation!</p>';
        return;
    }

    // Sort: pinned first, then newest first
    allChats.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return (b.updatedAt || b.timestamp || 0) - (a.updatedAt || a.timestamp || 0);
    });

    // Group by recency
    const now = Date.now(), DAY = 86400000;
    const groups = { pinned: [], today: [], yesterday: [], week: [], older: [] };
    const LABELS = { pinned: 'Pinned', today: 'Today', yesterday: 'Yesterday', week: 'Previous 7 Days', older: 'Older' };

    allChats.forEach(chat => {
        const age = now - (chat.updatedAt || chat.createdAt || chat.timestamp || 0);
        if (chat.pinned) groups.pinned.push(chat);
        else if (age < DAY) groups.today.push(chat);
        else if (age < 2 * DAY) groups.yesterday.push(chat);
        else if (age < 7 * DAY) groups.week.push(chat);
        else groups.older.push(chat);
    });

    Object.keys(groups).forEach(key => {
        if (groups[key].length === 0) return;

        const label = document.createElement('p');
        label.className = 'text-[11px] font-semibold text-gray-400 uppercase tracking-widest px-2 pt-4 pb-1 select-none';
        label.textContent = LABELS[key];
        container.appendChild(label);

        groups[key].forEach(chat => {
            const isActive = chat.id == currentChatId;
            const item = document.createElement('div');
            item.className = [
                'group relative flex items-center gap-1 px-3 py-2 rounded-lg cursor-pointer text-sm transition-all select-none',
                isActive ? 'bg-gray-100 text-black font-semibold' : 'hover:bg-gray-100 text-gray-700'
            ].join(' ');

            item.innerHTML = `
                <span class="flex-1 truncate" onclick="window.loadChatFromHistory('${chat.id}')">${chat.title}</span>
                <button type="button"
                        class="flex-shrink-0 p-1 rounded hover:bg-red-100 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        onclick="event.stopPropagation(); window.deleteSingleChat('${chat.id}')"
                        title="Delete chat">
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                    </svg>
                </button>
            `;
            container.appendChild(item);
        });
    });
};

/* ── loadChatFromHistory ───────────────────────────────────── */
window.loadChatFromHistory = function (chatId) {
    const allChats = _getAllChats();
    const chat = allChats.find(c => c.id == chatId);
    if (!chat) return;

    // Save current before switching
    if (chatHistory.length > 0 && currentChatId != chatId) saveChatHistory();

    chatHistory = chat.messages || [];
    currentChatId = chat.id;
    localStorage.setItem(ACTIVE_CHAT_KEY, currentChatId);

    const thinklyAiHero = document.getElementById('thinkly-ai-hero');
    if (thinklyAiHero && thinklyAiHero.renderChat) thinklyAiHero.renderChat();

    const mainContainer = document.getElementById('mainContainer');
    if (mainContainer && chatHistory.length > 0) {
        mainContainer.classList.add('is-chatting');
        mainContainer.classList.remove('UAbVe');
    }

    // Close sidebar on mobile after selecting
    const sidebar = document.getElementById('thinklySidebar');
    const overlay = document.getElementById('thinklySidebarOverlay');
    if (sidebar) sidebar.style.transform = 'translateX(-100%)';
    if (overlay) overlay.classList.remove('visible');

    window.renderThinklyHistory();
};

/* ── deleteSingleChat ──────────────────────────────────────── */
window.deleteSingleChat = function (chatId) {
    const allChats = _getAllChats().filter(c => c.id != chatId);
    _saveAllChats(allChats);
    if (currentChatId == chatId) window.startNewChat();
    else window.renderThinklyHistory();
};

/* ── deleteAllChats ────────────────────────────────────────── */
window.deleteAllChats = function () {
    if (!confirm('Delete all chat history? This cannot be undone.')) return;
    localStorage.removeItem(CHATS_STORAGE_KEY);
    localStorage.removeItem(ACTIVE_CHAT_KEY);
    chatHistory = [];
    currentChatId = null;
    window.startNewChat();
    window.renderThinklyHistory();
};

/* ── startNewChat ──────────────────────────────────────────── */
window.startNewChat = function () {
    // Save current if it has messages
    if (chatHistory.length > 0) saveChatHistory();

    // Reset state — generate new id for isolation
    chatHistory = [];
    currentChatId = 'chat_' + Date.now() + '_' + Math.floor(Math.random() * 99999);
    localStorage.setItem(ACTIVE_CHAT_KEY, currentChatId);

    // Clear chat output UI
    const thinklyAiHero = document.getElementById('thinkly-ai-hero');
    if (thinklyAiHero && thinklyAiHero.renderChat) thinklyAiHero.renderChat();
    const chatOutput = document.getElementById('chatOutput');
    const expandedChatOutput = document.getElementById('expandedChatOutput');
    if (chatOutput) chatOutput.innerHTML = '';
    if (expandedChatOutput) expandedChatOutput.innerHTML = '';

    // Reset inputs
    document.querySelectorAll('textarea').forEach(el => { el.value = ''; el.style.height = 'auto'; });

    // Reset main container
    const mainContainer = document.getElementById('mainContainer');
    if (mainContainer) mainContainer.classList.remove('is-chatting', 'UAbVe');

    // Show quick pills
    const quickPills = document.getElementById('quickPills');
    if (quickPills) quickPills.style.display = 'flex';

    // Close sidebar
    const sidebar = document.getElementById('thinklySidebar');
    const overlay = document.getElementById('thinklySidebarOverlay');
    if (sidebar) sidebar.style.transform = 'translateX(-100%)';
    if (overlay) overlay.classList.remove('visible');

    window.renderThinklyHistory();
};

// Auto-save when AI finishes responding
const _origChatPush = Array.prototype.push;
Object.defineProperty(chatHistory, 'push', {
    value: function (...items) {
        const r = _origChatPush.apply(this, items);
        if (items.some(i => i.type === 'ai' && !i.thinking)) {
            setTimeout(saveChatHistory, 600);
        }
        return r;
    },
    writable: true,
    configurable: true
});

function restoreActiveChat() {
    // Disabled — always start fresh, old chats accessible via sidebar
    console.log('🔥 Fresh session — history available in sidebar');
}

// ── Expose clean API object so later scripts can restore it ──────
window._nexCleanChatAPI = {
    startNewChat: window.startNewChat,
    deleteAllChats: window.deleteAllChats,
    renderThinklyHistory: window.renderThinklyHistory,
    loadChatFromHistory: window.loadChatFromHistory,
    deleteSingleChat: window.deleteSingleChat,
    getChatHistory: function () { return chatHistory; },
    saveChatHistory: saveChatHistory
};

// --- NEW: Auth View Logic (Moved from module script) ---
const authViewContainer = document.getElementById('auth-view-container');

function renderAuthView(view = 'login') {
    const isLogin = view === 'login';
    const title = document.getElementById('authModalTitle');
    if (title) title.innerHTML = `<svg class="sp l" viewBox="0 0 24 24"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/></svg>${isLogin ? 'Welcome <em>back</em>' : 'Join <em>NEXBOOK</em>'}<svg class="sp r" viewBox="0 0 24 24"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/></svg>`;
    authViewContainer.innerHTML = `
        <form id="authForm" class="nba__form">
            <button type="button" id="googleSignInBtn" class="nba__google">
                <img src="images/imgi_21_200px-Google__G__logo.svg%20(1).png" alt="Google logo" width="24" height="24"> Continue with Google
            </button>
            <div class="nba__or"><i></i><span>or</span><i></i></div>
            <label class="nba__field"><span class="ic"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></span><input type="email" name="email" required placeholder="Email Address"></label>
            <label class="nba__field"><span class="ic"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><input type="password" name="password" required placeholder="${isLogin ? 'Password' : 'Password (min. 6 characters)'}"><button type="button" class="eye" aria-label="Show password"><svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button></label>
            <button type="submit" class="nba__go">${isLogin ? 'Login' : 'Register'}<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
            ${isLogin
            ? `<p class="nba__swap">Don't have an account? <button type="button" id="showRegister">Register here</button></p>`
            : `<p class="nba__swap">Already have an account? <button type="button" id="showLogin">Login here</button></p>`}
            <p class="nba__terms">By continuing, you agree to our <a href="terms-and-conditions.html" target="_blank">Terms &amp; Conditions</a> and <a href="privacy-policy.html" target="_blank">Privacy Policy</a></p>
            <p class="nba__trust"><span class="avs">${['Aarav','Ananya','Rohit','Priya','Kabir'].map(n=>`<img src="${(window.NB_PREMIUM||{}).geoAvatar?window.NB_PREMIUM.geoAvatar(n):''}" alt="" width="26" height="26">`).join('')}</span>Trusted by <b>39,000+</b> students</p>
        </form>
    `;
    const swap = document.getElementById(isLogin ? 'showRegister' : 'showLogin');
    if (swap) swap.onclick = () => renderAuthView(isLogin ? 'register' : 'login');
    document.getElementById('googleSignInBtn').addEventListener('click', () => window.handleGoogleSignIn());
    const eye = authViewContainer.querySelector('.eye');
    if (eye) eye.addEventListener('click', () => { const inp = authViewContainer.querySelector('input[name="password"]'); inp.type = inp.type === 'password' ? 'text' : 'password'; eye.classList.toggle('on'); });
}

// --- REPLACED: Profile Dashboard Logic with Event Delegation ---
const profileDashboardContent = document.getElementById('profileDashboardContent');

// Pixel-art identicon avatar generator
function generatePixelAvatar(seed) {
    let h = 5381;
    for (let i = 0; i < seed.length; i++) { h = ((h << 5) + h) + seed.charCodeAt(i); h |= 0; }
    const palettes = [
        ['#e63946','#f1faee','#a8dadc','#457b9d','#1d3557'],
        ['#264653','#2a9d8f','#e9c46a','#f4a261','#e76f51'],
        ['#7209b7','#560bad','#480ca8','#3a0ca3','#4cc9f0'],
        ['#606c38','#283618','#fefae0','#dda15e','#bc6c25'],
        ['#d62828','#f77f00','#fcbf49','#eae2b7','#003049'],
        ['#023e8a','#0077b6','#0096c7','#00b4d8','#90e0ef'],
        ['#6d6875','#b5838d','#e5989b','#ffb4a2','#ffcdb2'],
        ['#10002b','#3c096c','#5a189a','#7b2cbf','#c77dff'],
    ];
    const p = palettes[Math.abs(h) % palettes.length];
    const sz = 100, gs = 8, cs = sz / gs;
    const half = Math.ceil(gs / 2);
    let cells = '';
    let bits = h;
    for (let row = 0; row < gs; row++) {
        for (let col = 0; col < half; col++) {
            bits = (bits * 48271 + 1) | 0;
            if ((bits & 3) < 3) {
                const ci = (Math.abs(bits >> 2) % (p.length - 1)) + 1;
                const c = p[ci];
                cells += `<rect x="${col*cs}" y="${row*cs}" width="${cs}" height="${cs}" fill="${c}"/>`;
                cells += `<rect x="${(gs-1-col)*cs}" y="${row*cs}" width="${cs}" height="${cs}" fill="${c}"/>`;
            }
        }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sz} ${sz}"><defs><clipPath id="c"><circle cx="${sz/2}" cy="${sz/2}" r="${sz/2}"/></clipPath></defs><g clip-path="url(#c)"><rect width="${sz}" height="${sz}" fill="${p[0]}"/>${cells}</g></svg>`;
    return 'data:image/svg+xml;base64,' + btoa(svg);
}

function renderProfileDashboard() {
    const user = window.currentUser;
    const userInitial = user ? (user.displayName ? user.displayName[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : 'U')) : 'U';
    const userName = user ? (user.displayName || user.email) : 'User';
    const isLoggedIn = !!user;
    const avatarPixelSrc = generatePixelAvatar(userName || 'U');

    profileDashboardContent.innerHTML = `
            <style>
            .nbd-banner{width:100%;overflow:hidden;position:relative;}
            .nbd-banner img{width:100%;height:auto;max-height:260px;object-fit:cover;object-position:top center;display:block;}
            .nbd-banner::after{content:'';position:absolute;bottom:0;left:0;right:0;height:90px;background:linear-gradient(to bottom,transparent,#fdf8ef);pointer-events:none;}
            .nbd{max-width:1010px;margin:0 auto;padding:22px 26px 90px;font-family:Inter,system-ui,sans-serif;color:#111110;}
            .nbd *{-webkit-tap-highlight-color:transparent;}
            .nbd .lbl{display:flex;align-items:center;gap:14px;font:700 .72rem/1 Inter,system-ui;letter-spacing:.13em;color:#b98a12;text-transform:uppercase;margin:30px 0 14px;}
            .nbd .lbl::after{content:'';flex:1;height:1px;background:rgba(17,17,16,0.09);}
            .nbd-ttl{font:700 clamp(2rem,4.5vw,2.7rem)/1.1 'Playfair Display',Georgia,serif;color:#111110;display:flex;align-items:flex-start;gap:8px;}
            .nbd-ttl .sp{color:#d4a017;font-size:1.2rem;line-height:1;margin-top:6px;}
            .nbd-uline{display:block;width:104px;height:8px;margin:8px 0 18px;}
            .nbd-uline path{stroke:#d4a017;stroke-width:2.6;fill:none;stroke-linecap:round;}
            .nbd-user{display:flex;align-items:center;gap:16px;cursor:pointer;padding:10px 14px;border-radius:18px;transition:background .2s;margin:0 -14px;}
            .nbd-user:hover{background:rgba(17,17,16,0.04);}
            .nbd-av{width:58px;height:58px;border-radius:50%;overflow:hidden;display:grid;place-items:center;flex:none;box-shadow:0 6px 20px -6px rgba(17,17,16,0.22);border:none;padding:0;}
            .nbd-av img{width:100%;height:100%;object-fit:cover;display:block;image-rendering:pixelated;border-radius:50%;}
            .nbd-uinfo{flex:1;min-width:0;}
            .nbd-uname{font:700 1.15rem/1.25 'Playfair Display',Georgia,serif;color:#111110;}
            .nbd-usub{font:400 .82rem/1.4 Inter,system-ui;color:rgba(17,17,16,0.5);margin-top:2px;}
            .nbd-chip{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:5px 13px;border-radius:999px;background:#fff;border:1px solid rgba(17,17,16,0.1);font:600 .75rem/1 Inter,system-ui;color:#111110;}
            .nbd-chip svg{width:14px;height:14px;stroke:#111110;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round;}
            .nbd-chev{width:18px;height:18px;stroke:rgba(17,17,16,0.35);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none;transition:transform .3s;}
            .nbd-user.is-open .nbd-chev{transform:rotate(180deg);}
            .nbd-logout-drop{max-height:0;overflow:hidden;transition:max-height .3s ease,padding .3s ease;padding:0 0;}
            .nbd-logout-drop.is-open{max-height:60px;padding:8px 0 4px;}
            .nbd-stuff{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;}
            .nbd-card{display:flex;align-items:center;gap:13px;background:#fffdf8;border:1px solid rgba(17,17,16,0.08);border-radius:18px;padding:17px 16px;cursor:pointer;text-align:left;transition:transform .25s,box-shadow .25s,border-color .25s;width:100%;text-decoration:none;}
            .nbd-card:hover{transform:translateY(-2px);box-shadow:0 12px 26px -14px rgba(17,17,16,0.25);border-color:rgba(212,160,23,0.4);}
            .nbd-cic{width:44px;height:44px;border-radius:50%;background:#f9efdb;display:grid;place-items:center;flex:none;}
            .nbd-cic svg{width:21px;height:21px;stroke:#b98a12;stroke-width:1.7;fill:none;stroke-linecap:round;stroke-linejoin:round;}
            .nbd-ct{flex:1;min-width:0;}
            .nbd-ct strong{display:block;font:700 1.02rem/1.25 'Playfair Display',Georgia,serif;color:#111110;}
            .nbd-ct small{display:block;font:400 .77rem/1.35 Inter,system-ui;color:rgba(17,17,16,0.48);margin-top:2px;}
            .nbd-arrow{width:17px;height:17px;stroke:#111110;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none;opacity:.65;transition:transform .25s;}
            .nbd-card:hover .nbd-arrow{transform:translateX(3px);}
            .nbd-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:13px;}
            .nbd-tile{display:flex;flex-direction:column;align-items:flex-start;gap:9px;background:#fffdf8;border:1px solid rgba(17,17,16,0.08);border-radius:16px;padding:16px 15px;cursor:pointer;text-align:left;text-decoration:none;transition:transform .25s,box-shadow .25s,border-color .25s;}
            .nbd-tile:hover{transform:translateY(-2px);box-shadow:0 12px 26px -14px rgba(17,17,16,0.22);border-color:rgba(212,160,23,0.4);}
            .nbd-tic{width:40px;height:40px;border-radius:50%;background:#f9efdb;display:grid;place-items:center;}
            .nbd-tic svg{width:19px;height:19px;stroke:#b98a12;stroke-width:1.7;fill:none;stroke-linecap:round;stroke-linejoin:round;}
            .nbd-tile strong{font:700 .93rem/1.25 'Playfair Display',Georgia,serif;color:#111110;}
            .nbd-tile small{font:400 .74rem/1.4 Inter,system-ui;color:rgba(17,17,16,0.48);}
            .nbd-cols{display:grid;grid-template-columns:1fr 1fr;gap:0 34px;align-items:start;}
            .nbd-comm{display:grid;grid-template-columns:1fr;gap:11px;}
            .nbd-comm .nbd-card{padding:14px 16px;}
            .nbd-ext{width:14px;height:14px;stroke:rgba(17,17,16,0.4);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none;}
            .nbd-acctrow{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;background:#fffdf8;border:1px solid rgba(17,17,16,0.08);border-radius:18px;padding:18px 10px;}
            .nbd-acct{display:flex;flex-direction:column;align-items:center;gap:8px;background:none;border:none;cursor:pointer;padding:8px 2px;border-radius:12px;text-decoration:none;transition:background .2s;}
            .nbd-acct:hover{background:#f9efdb;}
            .nbd-acct svg{width:22px;height:22px;stroke:#111110;stroke-width:1.6;fill:none;stroke-linecap:round;stroke-linejoin:round;}
            .nbd-acct span{font:600 .72rem/1.25 Inter,system-ui;color:#111110;text-align:center;}
            .nbd-foot{background:#f9efdb;border-radius:20px 20px 0 0;padding:16px 24px;display:flex;align-items:center;gap:18px;flex-wrap:wrap;border-top:1px solid rgba(212,160,23,0.18);}
            .nbd-foot img{height:80px;width:auto;object-fit:contain;mix-blend-mode:multiply;flex:none;}
            .nbd-foot-t{flex:1 1 190px;min-width:170px;}
            .nbd-foot-t b{display:block;font:700 1.1rem/1.35 'Playfair Display',Georgia,serif;color:#111110;}
            .nbd-fline{display:block;width:88px;height:7px;margin-top:6px;}
            .nbd-fline path{stroke:#d4a017;stroke-width:2.4;fill:none;stroke-linecap:round;}
            .nbd-links{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font:500 .8rem/1 Inter,system-ui;color:rgba(17,17,16,0.55);}
            .nbd-links a,.nbd-links button{color:rgba(17,17,16,0.62);text-decoration:none;background:none;border:none;font:inherit;cursor:pointer;padding:4px 2px;}
            .nbd-links a:hover,.nbd-links button:hover{color:#111110;text-decoration:underline;}
            .nbd-links i{font-style:normal;color:rgba(17,17,16,0.3);}
            .nbd-acct[href]{text-decoration:none;}
            .nbd-logout{display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:12px;border:1.5px solid #d43c3c;background:transparent;color:#d43c3c;font:600 .88rem/1 Inter,system-ui;cursor:pointer;transition:background .2s,color .2s;}
            .nbd-logout:hover{background:#d43c3c;color:#fff;}
            .nbd-logout svg{width:16px;height:16px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
            @media(max-width:760px){
                .nbd-banner img{height:170px;}
                .nbd{padding:18px 16px 80px;}
                .nbd-stuff{grid-template-columns:1fr;}
                .nbd-grid{grid-template-columns:1fr 1fr;}
                .nbd-cols{grid-template-columns:1fr;}
                .nbd-acctrow{grid-template-columns:repeat(3,1fr);margin-top:14px;}
                .nbd-foot{flex-direction:row;text-align:left;gap:10px;padding:10px 16px;border-radius:14px 14px 0 0;margin-bottom:70px;}
                .nbd-foot img{height:40px;}
                .nbd-foot-t{flex:1 1 auto;min-width:0;}
                .nbd-foot-t b{font-size:.78rem;line-height:1.3;}
                .nbd-fline{margin:6px auto 0;}
                .nbd-links{justify-content:center;}
            }
            </style>
            <div class="nbd-banner">
                <img src="images/upeer.avif" alt="" loading="lazy" decoding="async">
            </div>
            <div class="nbd">
                <h2 class="nbd-ttl">My Dashboard<span class="sp">&#10022;</span></h2>
                <svg class="nbd-uline" viewBox="0 0 104 8"><path d="M2 5 C 30 1, 74 1, 102 4"/><path d="M14 7 C 34 4.5, 58 4.5, 78 6.5"/></svg>
                <div class="nbd-user" id="dashboardUserProfile">
                    <div class="nbd-av"><img src="${avatarPixelSrc}" alt="${userInitial}"></div>
                    <div class="nbd-uinfo">
                        <div class="nbd-uname">${userName}</div>
                        <div class="nbd-usub">${isLoggedIn ? 'Your Community, Your Nexbook.' : 'Login to access all features'}</div>
                        ${isLoggedIn ? '<span class="nbd-chip"><svg viewBox="0 0 24 24"><path d="M12 3L1 9l11 6 9-4.9V17M5 11.2V16c0 1.7 3.1 3 7 3s7-1.3 7-3v-4.8"/></svg>Student</span>' : ''}
                    </div>
                    ${isLoggedIn ? '<svg class="nbd-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>' : ''}
                </div>
                ${isLoggedIn ? '<div class="nbd-logout-drop" id="dashboardLogoutDrop"><button id="dashboardLogoutBtn" class="nbd-logout"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>Logout</button></div>' : ''}

                <div class="lbl">My Stuff</div>
                <div class="nbd-stuff">
                    <button id="dashboardMyOrdersBtn" class="nbd-card">
                        <span class="nbd-cic"><svg viewBox="0 0 24 24"><path d="M6 7h12l1 14H5L6 7z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg></span>
                        <span class="nbd-ct"><strong>My Orders</strong><small>Track your purchases</small></span>
                        <svg class="nbd-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
                    </button>
                    <button id="dashboardMyBackpackBtn" class="nbd-card">
                        <span class="nbd-cic"><svg viewBox="0 0 24 24"><path d="M4 9h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9z"/><path d="M9 9V4a3 3 0 0 1 6 0v5M8 14h8"/></svg></span>
                        <span class="nbd-ct"><strong>My Backpack</strong><small>Saved books &amp; resources</small></span>
                        <svg class="nbd-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
                    </button>
                    <button id="dashboardSellBookBtn" class="nbd-card">
                        <span class="nbd-cic"><svg viewBox="0 0 24 24"><path d="M20 12l-8.5 8.5a2.1 2.1 0 0 1-3 0L3 15v-4l8.5-8.5a2.1 2.1 0 0 1 3 0L20 8v4z" transform="rotate(90 12 12)"/><circle cx="9" cy="9" r="1.4"/></svg></span>
                        <span class="nbd-ct"><strong>My Listings</strong><small>Books you're selling</small></span>
                        <svg class="nbd-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
                    </button>
                </div>

                <div class="lbl">Explore Nexbook</div>
                <div class="nbd-grid">
                    <button id="dashboardRequestBookBtn" class="nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg></span>
                        <strong>Request a Book</strong><small>Can't find a book?</small>
                    </button>
                    <a href="buy-books.html" class="nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M3 4h2l2.6 12h11.2L21 8H6"/></svg></span>
                        <strong>Buy Books</strong><small>Discover &amp; buy from students</small>
                    </a>
                    <button data-scroll-target="#academy-x" class="dashboard-scroll-btn nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><path d="M12 3L1 9l11 6 11-6-11-6zM5 11.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-5.8"/></svg></span>
                        <strong>AcademyX Courses</strong><small>Learn. Practice. Grow.</small>
                    </button>
                    <button data-scroll-target="#free-books" class="dashboard-scroll-btn nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><path d="M12 6a8 8 0 0 0-6-2.3c-1 0-2 .2-3 .5v14.3A9 9 0 0 1 6 18c2.3 0 4.4.9 6 2.3m0-14.3a8 8 0 0 1 6-2.3c1 0 2 .2 3 .5v14.3A9 9 0 0 0 18 18a9 9 0 0 0-6 2.3M12 6v14.3"/></svg></span>
                        <strong>Free Books</strong><small>Explore free downloads</small>
                    </button>
                    <button data-scroll-target="#gamification" class="dashboard-scroll-btn nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-2.6L17 21l-1.5-7.5"/></svg></span>
                        <strong>Leaderboard</strong><small>Top students &amp; contributors</small>
                    </button>
                    <a href="checkportal.html" target="_blank" class="nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5l8-3z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg></span>
                        <strong>Verify Credentials</strong><small>Verify your college ID</small>
                    </a>
                    <button data-scroll-target="#study-material" class="dashboard-scroll-btn nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg></span>
                        <strong>Study Material</strong><small>Notes, papers &amp; resources</small>
                    </button>
                    <a href="coat.html" class="nbd-tile">
                        <span class="nbd-tic"><svg viewBox="0 0 24 24"><path d="M9 3l3 2 3-2 5 4-2 3-1-1v12H7V9L6 10 4 7l5-4z"/></svg></span>
                        <strong>Blazer &amp; Lab Coat</strong><small>Winter blazer, lab coat</small>
                    </a>
                </div>

                <div class="nbd-cols">
                    <div>
                        <div class="lbl">Community</div>
                        <div class="nbd-comm">
                            <a href="https://nexamigo.tech" target="_blank" rel="noopener noreferrer" class="nbd-card">
                                <span class="nbd-cic"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>
                                <span class="nbd-ct"><strong>NeX Community</strong><small>Connect. Share. Learn together.</small></span>
                                <svg class="nbd-ext" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>
                            </a>
                            <a href="https://t.me/TheNEXBOOK" target="_blank" rel="noopener noreferrer" class="nbd-card">
                                <span class="nbd-cic"><svg viewBox="0 0 24 24"><path d="M22 3L2 10.5l6 2M22 3l-4 17-8.5-7.5M22 3L8 12.5v6l3.5-4"/></svg></span>
                                <span class="nbd-ct"><strong>Join Telegram</strong><small>Stay updated</small></span>
                                <svg class="nbd-ext" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>
                            </a>
                            <a href="https://whatsapp.com/channel/0029Vb7L6w50VycNRgg99Q1o" target="_blank" rel="noopener noreferrer" class="nbd-card">
                                <span class="nbd-cic"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z"/><path d="M9 10c.5 2.5 2.5 4.5 5 5l1.5-1.5"/></svg></span>
                                <span class="nbd-ct"><strong>Join WhatsApp</strong><small>Campus groups</small></span>
                                <svg class="nbd-ext" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>
                            </a>
                        </div>
                    </div>
                    <div>
                        <div class="lbl">Account &amp; Support</div>
                        <div class="nbd-acctrow">
                            <button id="dashboardEditProfileBtn" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
                                <span>Edit Profile</span>
                            </button>
                            <button id="dashboardSettingsBtn" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                                <span>Settings</span>
                            </button>
                            <a href="mailto:contact@nexbook.tech" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><path d="M3 13a9 9 0 0 1 18 0"/><path d="M3 13v4a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2zM21 13v4a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2zM18 19a3 3 0 0 1-3 3h-2"/></svg>
                                <span>Help &amp; Support</span>
                            </a>
                            <button id="dashboardFeedbackBtn" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><path d="M21 12c0 4.4-4 8-9 8a10 10 0 0 1-4.3-1L3 20l1.4-3.7A7.4 7.4 0 0 1 3 12c0-4.4 4-8 9-8s9 3.6 9 8z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/></svg>
                                <span>Feedback</span>
                            </button>
                            <button id="dashboardJoinTeamBtn" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><path d="M11 17l-1.5 1.5a2.1 2.1 0 0 1-3 -3L11 11l3-3 5.5 1 2 2.5-3 3-4-1"/><path d="M2.5 11.5L8 6l4 1"/></svg>
                                <span>Join Our Team</span>
                            </button>
                            <a href="terms-and-conditions.html" target="_blank" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/></svg>
                                <span>Terms &amp; Conditions</span>
                            </a>
                            <a href="privacy-policy.html" target="_blank" class="nbd-acct">
                                <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                                <span>Privacy Policy</span>
                            </a>
                            <button data-scroll-target="#about-us" class="nbd-acct dashboard-scroll-btn">
                                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
                                <span>About Us</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="nbd-foot">
                <img src="images/footerdashboard.avif" alt="" loading="lazy" decoding="async">
                <div class="nbd-foot-t">
                    <b>Learning together.<br>Growing together.</b>
                    <svg class="nbd-fline" viewBox="0 0 88 7"><path d="M2 4.5 C 26 1.5, 62 1.5, 86 4"/></svg>
                </div>
            </div>
        `;

    // User profile tap - toggle logout dropdown
    bindDashboardEvents();

    // Auth gate helper
    const requireAuth = (fn) => {
        if (!window.currentUser) {
            ModalManager.closeUI('profileDashboardModal');
            ModalManager.currentOpenModal = null;
            setTimeout(() => {
                renderAuthView('login');
                ModalManager.open('authModal');
            }, 200);
            return;
        }
        fn();
    };

    // --- In-dashboard sub-page navigation ---
    let _dashMainHTML = null;
    function dashboardShowSubPage(title, renderFn) {
        _dashMainHTML = profileDashboardContent.innerHTML;
        const scrollTop = profileDashboardContent.scrollTop;
        profileDashboardContent.innerHTML = `
            <style>
            .nbd-sub-back{display:inline-flex;align-items:center;gap:8px;background:none;border:none;cursor:pointer;font:600 .88rem/1 Inter,system-ui;color:rgba(17,17,16,0.6);padding:14px 20px 6px;transition:color .2s;}
            .nbd-sub-back:hover{color:#111110;}
            .nbd-sub-back svg{width:18px;height:18px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
            .nbd-sub-title{font:700 clamp(1.4rem,3.5vw,1.8rem)/1.2 'Playfair Display',Georgia,serif;color:#111110;padding:10px 20px 16px;}
            .nbd-sub-body{padding:0 20px 40px;min-height:200px;}
            </style>
            <button class="nbd-sub-back" id="nbd-sub-back-btn"><svg viewBox="0 0 24 24"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>Dashboard</button>
            <h2 class="nbd-sub-title">${title}</h2>
            <div class="nbd-sub-body" id="nbd-sub-body">
                <div style="display:flex;align-items:center;justify-content:center;padding:60px 0;">
                    <div style="width:40px;height:40px;border:3.5px solid #111110;border-top-color:transparent;border-radius:50%;animation:spin 0.7s linear infinite;"></div>
                </div>
            </div>
        `;
        profileDashboardContent.scrollTop = 0;
        document.getElementById('nbd-sub-back-btn').onclick = () => {
            profileDashboardContent.innerHTML = _dashMainHTML;
            profileDashboardContent.scrollTop = scrollTop;
            _dashMainHTML = null;
            bindDashboardEvents();
        };
        renderFn(document.getElementById('nbd-sub-body'));
    }

    function bindDashboardEvents() {
        const userProfile = document.getElementById('dashboardUserProfile');
        if (userProfile && !!window.currentUser) {
            userProfile.onclick = (e) => {
                e.stopPropagation();
                userProfile.classList.toggle('is-open');
                const drop = document.getElementById('dashboardLogoutDrop');
                if (drop) drop.classList.toggle('is-open');
            };
        }
    }

    // Event Delegation on Parent Container
    profileDashboardContent.onclick = (e) => {
        if (e.target.closest('#dashboardUserProfile') || e.target.closest('#dashboardLogoutDrop')) return;
        if (e.target.closest('#nbd-sub-back-btn')) return;

        const button = e.target.closest('button');
        if (!button) return;

        if (button.id === 'dashboardMyOrdersBtn') {
            requireAuth(() => dashboardShowSubPage('My Orders', async (container) => {
                const user = window.currentUser;
                try {
                    const snap = await db.collection('orders').where('ownerUid', '==', user.uid).orderBy('createdAt', 'desc').get();
                    if (snap.empty) { container.innerHTML = '<div style="text-align:center;color:rgba(17,17,16,0.45);padding:60px 0;">You have no past orders.</div>'; return; }
                    myOrdersContent.innerHTML = '';
                    renderOrdersModal(user);
                    setTimeout(() => { container.innerHTML = myOrdersContent.innerHTML; }, 100);
                } catch(err) { container.innerHTML = '<div style="text-align:center;color:#d43c3c;padding:60px 0;">Failed to load orders.</div>'; }
            }));
        } else if (button.id === 'dashboardMyBackpackBtn') {
            requireAuth(() => dashboardShowSubPage('My Backpack', async (container) => {
                const user = window.currentUser;
                try {
                    await renderBackpackModal(user);
                    container.innerHTML = myBackpackContent.innerHTML;
                    container.querySelectorAll('.remove-from-backpack-btn').forEach(btn => {
                        btn.onclick = () => { removeFromBackpack(btn.dataset.uniqueId); dashboardShowSubPage('My Backpack', async (c) => { await renderBackpackModal(user); c.innerHTML = myBackpackContent.innerHTML; }); };
                    });
                } catch(err) { container.innerHTML = '<div style="text-align:center;color:#d43c3c;padding:60px 0;">Failed to load backpack.</div>'; }
            }));
        } else if (button.id === 'dashboardEditProfileBtn') {
            requireAuth(() => dashboardShowSubPage('Edit Profile', (container) => {
                const user = window.currentUser;
                container.innerHTML = `
                    <form id="dashSubEditForm" style="display:grid;gap:16px;max-width:480px;">
                        <div><label style="font:600 .82rem/1.4 Inter,system-ui;color:rgba(17,17,16,0.6);margin-bottom:4px;display:block;">Full Name</label><input name="displayName" required value="${user.displayName || ''}" style="width:100%;padding:10px 14px;border:1.5px solid rgba(17,17,16,0.12);border-radius:12px;font:400 .95rem/1.4 Inter,system-ui;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#b98a12'" onblur="this.style.borderColor='rgba(17,17,16,0.12)'"/></div>
                        <div><label style="font:600 .82rem/1.4 Inter,system-ui;color:rgba(17,17,16,0.6);margin-bottom:4px;display:block;">College Name</label><input name="collegeName" value="Xavier College" style="width:100%;padding:10px 14px;border:1.5px solid rgba(17,17,16,0.12);border-radius:12px;font:400 .95rem/1.4 Inter,system-ui;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#b98a12'" onblur="this.style.borderColor='rgba(17,17,16,0.12)'"/></div>
                        <div><label style="font:600 .82rem/1.4 Inter,system-ui;color:rgba(17,17,16,0.6);margin-bottom:4px;display:block;">Phone Number</label><input name="phoneNumber" value="" style="width:100%;padding:10px 14px;border:1.5px solid rgba(17,17,16,0.12);border-radius:12px;font:400 .95rem/1.4 Inter,system-ui;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#b98a12'" onblur="this.style.borderColor='rgba(17,17,16,0.12)'"/></div>
                        <button type="submit" style="margin-top:8px;padding:13px;border-radius:12px;background:#111110;color:#fff;font:700 .95rem/1 Inter,system-ui;border:none;cursor:pointer;transition:opacity .2s;">Save Changes</button>
                    </form>
                `;
                document.getElementById('dashSubEditForm').onsubmit = async (ev) => {
                    ev.preventDefault();
                    const btn = ev.target.querySelector('button[type="submit"]');
                    btn.textContent = 'Saving...'; btn.disabled = true;
                    try {
                        await user.updateProfile({ displayName: ev.target.elements.displayName.value });
                        showToast('Profile updated!');
                        document.getElementById('nbd-sub-back-btn')?.click();
                        renderProfileDashboard();
                    } catch(err) { showToast('Failed to update.', true); btn.textContent = 'Save Changes'; btn.disabled = false; }
                };
            }));
        } else if (button.id === 'dashboardSettingsBtn') {
            requireAuth(() => { renderSettingsModal(); });
        } else if (button.id === 'dashboardSellBookBtn') {
            requireAuth(() => {
                ModalManager.closeUI('profileDashboardModal');
                ModalManager.currentOpenModal = null;
                setTimeout(() => document.getElementById('sellBookBtnHero')?.click(), 200);
            });
        } else if (button.id === 'dashboardRequestBookBtn') {
            requireAuth(() => { ModalManager.open('requestModal'); });
        } else if (button.id === 'dashboardFeedbackBtn') {
            requireAuth(() => { renderFeedbackModal(); });
        } else if (button.id === 'dashboardJoinTeamBtn') {
            requireAuth(() => { ModalManager.open('joinUsModal'); });
        } else if (button.id === 'dashboardLogoutBtn') {
            ModalManager.open('logoutConfirmModal');
        }

        if (button.classList.contains('dashboard-scroll-btn')) {
            e.preventDefault();
            e.stopPropagation();
            const target = button.dataset.scrollTarget;
            ModalManager.closeUI('profileDashboardModal');
            ModalManager.currentOpenModal = null;
            setTimeout(() => {
                document.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
        }
    };
}

// --- NEW: Moved setButtonLoading to global scope ---
function setButtonLoading(button, isLoading, originalText) {
    if (isLoading) {
        if (!button.dataset.originalText) {
            button.dataset.originalText = originalText;
        }
        button.disabled = true;
        button.classList.add('btn-loading');
        // A more generic loading text
        button.textContent = 'Processing...';
    } else {
        button.disabled = false;
        button.classList.remove('btn-loading');
        button.textContent = button.dataset.originalText || originalText;
        delete button.dataset.originalText; // Clean up
    }
}

// --- NEW: Edit Profile, Settings, Legal Modals ---
function renderEditProfileModal(user) {
    const modal = document.getElementById('editProfileModal');
    const content = modal.querySelector('.modal-content');

    // In a real app, you'd fetch this from Firestore
    const userProfile = {
        phone: '9876543210', // Placeholder
        college: 'Xavier College' // Placeholder
    };

    content.innerHTML = `
        <div class="flex-shrink-0 flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 md:backdrop-blur-md z-10">
            <h2 class="text-2xl font-bold logo-font">Edit Profile</h2>
            <button id="closeEditProfileModalBtn" class="bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-all button-animation" aria-label="Close">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
        </div>
        <div class="p-8">
            <form id="editProfileForm" class="space-y-4">
                <div><label class="font-semibold text-gray-700">Full Name</label><input name="displayName" required value="${user.displayName || ''}" class="w-full p-2 border border-gray-300 rounded-md"/></div>
                <div><label class="font-semibold text-gray-700">College Name</label><input name="collegeName" required value="${userProfile.college}" class="w-full p-2 border border-gray-300 rounded-md"/></div>
                <div><label class="font-semibold text-gray-700">Phone Number</label><input name="phoneNumber" required value="${userProfile.phone}" class="w-full p-2 border border-gray-300 rounded-md"/></div>
                <div class="pt-4">
                    <button type="submit" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Save Changes</button>
                </div>
            </form>
        </div>
    `;
    ModalManager.open('editProfileModal');

    document.getElementById('editProfileForm').onsubmit = async (e) => {
        e.preventDefault();
        const form = e.target;
        const button = form.querySelector('button[type="submit"]');
        const originalText = button.textContent;
        setButtonLoading(button, true, originalText);

        const newName = form.elements.displayName.value;
        // In a real app, you would also save collegeName and phoneNumber to Firestore
        try {
            await user.updateProfile({ displayName: newName });
            showToast('Profile updated successfully!');
            ModalManager.close('editProfileModal');
            renderProfileDashboard(); // Refresh dashboard to show new name
        } catch (error) {
            showToast('Failed to update profile. Please try again.', true);
            console.error("Profile update error:", error);
        } finally {
            setButtonLoading(button, false, originalText);
        }
    };
}

function renderSettingsModal() {
    console.log('🔧 renderSettingsModal called');
    ModalManager.open('settingsModal');
}

function renderLegalAboutModal() {
    const modal = document.getElementById('legalAboutModal');
    const content = modal.querySelector('.modal-content');
    content.innerHTML = `
        <div class="p-8 text-center">
            <h2 class="text-3xl font-bold logo-font mb-4">NEXBOOK</h2>
            <p class="text-gray-500 mb-8">Copyright © 2026, NEXBOOK.tech</p>
            <div class="border-t pt-6">
                <button id="legalInfoLink" class="font-semibold text-black hover:underline">Legal Information</button>
            </div>
        </div>
    `;
    ModalManager.open('legalAboutModal');

    document.getElementById('legalInfoLink').onclick = () => {
        ModalManager.close('legalAboutModal');
        ModalManager.open('legalInfoModal');
    };
}

// --- NEW: Feedback Modal ---
function renderFeedbackModal(isSuccess = false) {
    console.log('💬 renderFeedbackModal called, isSuccess:', isSuccess);
    // Feedback modal is already in HTML, just open it
    // If success view needed, we can handle it separately
    if (isSuccess) {
        // Show success message via toast instead
        showToast('Thank you for your feedback! 🎉', 'success');
    } else {
        const modal = document.getElementById('feedbackModal');
        console.log('💬 Feedback modal element:', modal);
        if (modal) {
            ModalManager.open('feedbackModal');
        } else {
            console.error('❌ Feedback modal not found!');
        }
    }
}

// --- BACKPACK LOGIC (LOCALSTORAGE) ---
function getBackpack() {
    return JSON.parse(localStorage.getItem('NEXBOOKBackpack')) || [];
}

function saveBackpack(backpack) {
    localStorage.setItem('NEXBOOKBackpack', JSON.stringify(backpack));
}

function addToBackpack(item) {
    const backpack = getBackpack();
    // A more robust ID check, using title and price as a fallback unique key
    const uniqueId = item.id || `${item.title}-${item.price}`;
    if (!backpack.find(b => (b.id || `${b.title}-${b.price}`) === uniqueId)) {
        backpack.push({ ...item, uniqueId: uniqueId }); // Add a consistent uniqueId
        saveBackpack(backpack);
        showToast('Item added to Backpack!');
    } else {
        showToast('Item is already in your Backpack.');
    }
}

function removeFromBackpack(uniqueId) {
    let backpack = getBackpack();
    backpack = backpack.filter(item => item.uniqueId !== uniqueId);
    saveBackpack(backpack);
    renderBackpackModal(); // Re-render the modal content
}

// --- DOWNLOAD HELPER FUNCTIONS ---
function getDriveDownloadUrl(viewUrl) {
    const match = viewUrl.match(/d\/(.*?)(?:\/view|$)/);
    if (match && match[1]) {
        const fileId = match[1];
        return `https://drive.google.com/uc?export=download&id=${fileId}`;
    }
    return viewUrl; // Fallback
}

function triggerDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', filename || true);
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// --- ROBUST VIEW MORE/LESS SYSTEM ---
function initializeExpandableSections() {
    const buttonPositions = {};
    const initialMaxHeights = {};

    // Pre-calculate initial heights from CSS when the page loads
    document.querySelectorAll('[data-toggle="expand"]').forEach(button => {
        const controlsId = button.getAttribute('data-controls');
        if (controlsId) {
            const contentWrapper = document.getElementById(controlsId);
            if (contentWrapper && initialMaxHeights[controlsId] === undefined) {
                initialMaxHeights[controlsId] = window.getComputedStyle(contentWrapper).maxHeight;
            }
        }
    });

    document.body.addEventListener('click', function (event) {
        const button = event.target.closest('[data-toggle="expand"]');
        if (!button || button.getAttribute('data-animating') === 'true') return;

        event.preventDefault();

        const controlsId = button.getAttribute('data-controls');
        const contentWrapper = document.getElementById(controlsId);
        if (!contentWrapper) return;

        button.setAttribute('data-animating', 'true');

        const isExpanding = contentWrapper.getAttribute('data-expanded') !== 'true';
        const initialHeight = initialMaxHeights[controlsId];
        const keepMobileCoursePosition = controlsId === 'course-selection-container-wrapper'
            && window.matchMedia?.('(max-width: 767px)').matches;
        const mobileCourseScrollY = keepMobileCoursePosition ? window.scrollY : null;

        if (isExpanding) {
            buttonPositions[controlsId] = button.getBoundingClientRect().top;
        }

        if (!isExpanding) {
            contentWrapper.style.maxHeight = contentWrapper.scrollHeight + 'px';
        }

        const onTransitionEnd = () => {
            contentWrapper.removeEventListener('transitionend', onTransitionEnd);

            if (isExpanding) {
                contentWrapper.style.maxHeight = 'none';
            } else {
                contentWrapper.style.maxHeight = '';

                const storedTop = buttonPositions[controlsId];
                if (storedTop !== undefined) {
                    const newTop = button.getBoundingClientRect().top;
                    const scrollByY = newTop - storedTop;
                    if (Math.abs(scrollByY) > 1) {
                        window.scrollBy({ top: scrollByY, behavior: 'smooth' });
                    }
                }
            }
            if (keepMobileCoursePosition && mobileCourseScrollY !== null) {
                requestAnimationFrame(() => window.scrollTo(0, mobileCourseScrollY));
            }
            button.removeAttribute('data-animating');
        };

        // NEW: Scroll to target on collapse
        if (!isExpanding) {
            const scrollTargetId = button.dataset.scrollTarget;
            if (scrollTargetId) {
                const scrollTarget = document.getElementById(scrollTargetId);
                scrollTarget?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        contentWrapper.addEventListener('transitionend', onTransitionEnd);

        // NEW: Update all buttons that control this wrapper to keep them in sync
        const allControlButtons = document.querySelectorAll(`[data-toggle="expand"][data-controls="${controlsId}"]`);
        allControlButtons.forEach(btn => {
            const viewLessText = btn.dataset.viewLessText || 'View Less';
            const viewMoreText = btn.dataset.viewMoreText || 'View More';
            btn.textContent = isExpanding ? viewLessText : viewMoreText;
            btn.setAttribute('aria-expanded', String(isExpanding));
        });
        contentWrapper.setAttribute('data-expanded', String(isExpanding));

        // Show/hide the extra action button (e.g. "Explore Free Courses", "View All Courses")
        // The extra button id is derived from controlsId: strip "-wrapper" suffix → becomes section id
        const sectionId = controlsId.replace('-wrapper', '');
        const extraBtn = document.getElementById(`${sectionId}-extra-btn`);
        if (extraBtn) {
            if (isExpanding) {
                extraBtn.classList.remove('hidden');
            } else {
                extraBtn.classList.add('hidden');
            }
        }
        requestAnimationFrame(() => {
            if (isExpanding) {
                contentWrapper.style.maxHeight = contentWrapper.scrollHeight + 'px';
            } else {
                contentWrapper.style.maxHeight = initialHeight || '0px';
            }
        });
    });
}

function showToast(message, isError = false) {
    toast.textContent = message;
    toast.className = `toast show ${isError ? 'error' : ''}`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// NEW: Generic Confirmation Modal Helper
function showConfirmation({ title, message, confirmText, onConfirm, icon = 'warning' }) {
    const modal = document.getElementById('confirmActionModal');
    const modalTitle = modal.querySelector('#confirmActionTitle');
    const modalMessage = modal.querySelector('#confirmActionMessage');
    const confirmBtn = modal.querySelector('#confirmActionConfirmBtn');
    const cancelBtn = modal.querySelector('#confirmActionCancelBtn');
    const iconDiv = modal.querySelector('#confirmActionIcon');

    modalTitle.textContent = title;
    modalMessage.textContent = message;
    confirmBtn.textContent = confirmText;

    if (icon === 'warning') {
        iconDiv.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>`;
        confirmBtn.className = 'w-full h-12 bg-red-600 text-white hover:bg-red-700 rounded-lg font-semibold button-animation';
    }

    const confirmHandler = () => {
        onConfirm();
        ModalManager.close('confirmActionModal');
    };

    confirmBtn.onclick = confirmHandler;
    cancelBtn.onclick = () => ModalManager.close('confirmActionModal');
    ModalManager.open('confirmActionModal');
}

const preventDoubleClick = (handler) => {
    let isClickDisabled = false;
    return function (...args) {
        if (isClickDisabled) return;
        const button = this;
        isClickDisabled = true;
        handler.apply(this, args);
        setTimeout(() => { isClickDisabled = false; }, 400); // Cooldown period
    };
};

// --- RENDERING LOGIC ---
function createBackButton(text, onClick) {
    const button = document.createElement('button');
    button.className = 'mb-8 bg-gray-200 text-gray-800 rounded-lg font-semibold py-2 px-4 flex items-center justify-center transition-all duration-300 hover:bg-black hover:text-white transform hover:-translate-x-1 button-animation';
    button.innerHTML = `← ${text}`;
    button.onclick = onClick;
    return button;
}

function createCenteredFlexContainer() {
    const flex = document.createElement('div');
    flex.className = 'flex flex-wrap justify-center gap-4';
    return flex;
}

function createTitle(text, isMobile = false) {
    const title = document.createElement('h3');
    const textSize = isMobile ? 'text-2xl' : 'text-3xl';
    title.className = `${textSize} font-bold mb-6 md:mb-8 text-center`;
    title.textContent = text;
    return title;
}

function nbFybMeta(name, data) {
    const hons = /honours/i.test(name);
    const m = name.match(/\(([^)]+)\)/); let tag = m ? m[1] : name; tag = tag.replace(/Honours\/Major Subjects|Honours/i, 'Hons').trim();
    const title = hons ? tag === 'Hons' ? name.replace(/\s*\(.*\)/, '') + ' Honours' : name.replace(/\s*\(.*\)/, '') : (m ? m[1] : name);
    const pal = { sci: ['#2f6bd8', '#e3ecfb'], arts: ['#e0662e', '#fbe9dd'], com: ['#1e9e63', '#e2f3e9'], bca: ['#7c3aed', '#ede6fb'], bba: ['#c07b17', '#f8ecd8'], pg: ['#334155', '#e8ecf2'] };
    const n = name.toLowerCase();
    const key = /m\.sc|m\.a|m\.com|m\.c\.a|master/.test(n) ? 'pg' : /b\.c\.a|computer application/.test(n) ? 'bca' : /b\.b\.a|business/.test(n) ? 'bba' : /b\.com|commerce/.test(n) ? 'com' : /b\.a|arts/.test(n) ? 'arts' : 'sci';
    let [color, soft] = pal[key];
    if (hons) { const hp = { sci: ['#6d5bd8', '#eae6fb'], arts: ['#d99a1f', '#faf0d6'], com: ['#0f766e', '#dcf0ee'] }; if (hp[key]) [color, soft] = hp[key]; }
    const subs = Object.values(data.groups || {}).flat().map((x) => x.replace(/\s*\(.*?\)/g, '')).filter((v, i, a) => a.indexOf(v) === i);
    const subjects = hons ? 'Major &amp; elective subjects' : subs.slice(0, 4).join(' &nbsp;·&nbsp; ');
    const spineCols = [color, shade(color, -18), '#eee5cf', shade(color, 26)];
    const labels = subs.slice(0, 4).map((x) => { const w = x.split(' ')[0]; return (x.length > 11 ? w : x).slice(0, 11); });
    const spines = labels.map((l, i) => {
        const x = 14 + i * 30, tilt = i === 3 ? ' transform="rotate(9 ' + (x + 13) + ' 120)"' : '';
        return '<g' + tilt + '><rect x="' + x + '" y="' + (28 + (i % 2) * 6) + '" width="26" height="' + (128 - (i % 2) * 6) + '" rx="4" fill="' + spineCols[i] + '"/><rect x="' + (x + 4) + '" y="' + (36 + (i % 2) * 6) + '" width="18" height="2.5" rx="1" fill="rgba(255,255,255,0.6)"/><rect x="' + (x + 4) + '" y="' + 146 + '" width="18" height="2.5" rx="1" fill="rgba(255,255,255,0.6)"/><text x="' + (x + 16) + '" y="' + (92 + (i % 2) * 3) + '" transform="rotate(90 ' + (x + 16) + ' ' + (92 + (i % 2) * 3) + ')" text-anchor="middle" font-family="Inter, system-ui" font-size="9.5" font-weight="700" letter-spacing="1.5" fill="' + (i === 2 ? 'rgba(17,17,16,0.55)' : 'rgba(255,255,255,0.92)') + '">' + l.toUpperCase() + '</text></g>';
    }).join('');
    const art = '<svg viewBox="0 0 170 160" aria-hidden="true"><circle cx="120" cy="70" r="55" fill="' + soft + '"/>' + spines + '<g fill="none" stroke="#5b7050" stroke-width="1.6" stroke-linecap="round"><path d="M152 128c0-10 6-16 12-18M152 128c0-7-5-12-10-13M152 128v18"/><ellipse cx="152" cy="150" rx="11" ry="6" fill="#efe9dc" stroke="#d9d3c6"/></g><g stroke="#111110" stroke-width="1.2" fill="none" stroke-linejoin="round"><path d="M12 12l1.2 3.2L16.5 16l-3.3 1.2L12 20.5l-1.2-3.3L7.5 16l3.3-.8z"/></g></svg>';
    const popular = /bachelor of arts|b\.a\. \(hon/i.test(name) || false;
    return { tag, title, color, soft, subjects, art, popular };
}
function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
function renderMajors() {
    const courseSelectionContainer = document.getElementById('course-selection-container');
    // Clear skeleton loaders before adding real content
    courseSelectionContainer.innerHTML = '';
    let content = '';
    const majors = Object.entries(courseData);
    // Using a more robust class for targeting
    majors.forEach(([name, data]) => {
        const meta = nbFybMeta(name, data);
        content += `
            <div class="cursor-pointer group course-major-item nb-fyb__card" data-major="${name}" style="--fyb:${meta.color};--fybSoft:${meta.soft}">
                ${meta.popular ? '<span class="nb-fyb__pop"><svg viewBox="0 0 24 24"><path d="M12 2c1 4-3 5-3 9a3 3 0 0 0 6 .5C16.5 9 13.5 7 12 2z" fill="#f0b429" stroke="none"/><path d="M8 14a4 4 0 0 0 8 0"/></svg>Popular on campus</span>' : ''}
                <div class="nb-fyb__body">
                    <span class="nb-fyb__tag">${meta.tag}</span>
                    <h3>${meta.title}</h3>
                    <span class="nb-fyb__bar"></span>
                    <p>${meta.subjects}</p>
                    <span class="nb-fyb__cta">Explore books <i><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></i></span>
                </div>
                <div class="nb-fyb__art">${meta.art}</div>
            </div>`;
    });
    courseSelectionContainer.innerHTML = content;
    const viewMoreContainer = document.getElementById('view-more-container-courses');
    const wrapper = document.getElementById('course-selection-container-wrapper');

    // Only show the "View More" button if there are more than 4 items
    // and the initial state of the wrapper is not expanded.
    if (majors.length > 4) {
        viewMoreContainer.classList.remove('hidden');
    }

    // Mobile gets a direct toggle so the visible "Show all courses" control
    // cannot be swallowed by the generic delegated expandable-section handler.
    const mobileCourseToggle = viewMoreContainer?.querySelector('[data-controls="course-selection-container-wrapper"]');
    mobileCourseToggle?.addEventListener('click', (event) => {
        if (!window.matchMedia?.('(max-width: 767px)').matches) return;
        event.preventDefault();
        event.stopPropagation();
        const expanded = wrapper.getAttribute('data-expanded') === 'true';
        const scrollY = window.scrollY;
        wrapper.setAttribute('data-expanded', String(!expanded));
        wrapper.style.maxHeight = expanded ? '' : 'none';
        mobileCourseToggle.textContent = expanded ? 'Show all courses' : 'Show fewer';
        mobileCourseToggle.setAttribute('aria-expanded', String(!expanded));
        requestAnimationFrame(() => window.scrollTo(0, scrollY));
    }, true);

    document.querySelectorAll('.course-major-item').forEach(card => {
        card.addEventListener('click', preventDoubleClick(function () {
            courseModalState.major = card.dataset.major;
            courseModalState.step = 'groups';
            renderCourseModal();
            ModalManager.open('courseModal');
        }));
    });
}

// --- NEW COURSE MODAL FLOW ---
function resetCourseModalState() {
    courseModalState = { major: null, group: null, subject: null, courseType: null, year: null, semester: null, step: 'majors', filters: { condition: 'All' } };
}

function renderCourseModal() {
    const isMobile = window.innerWidth < 768;
    const content = courseModalContent;
    const modalContentDiv = courseModal.querySelector('.modal-content');

    if (courseModalState.step === 'books') {
        // Hide the default close button for this specific view
        const defaultCloseBtn = document.getElementById('closeCourseModalBtn');
        if (defaultCloseBtn) {
            defaultCloseBtn.style.display = 'none';
        }

        // For the 'books' step, make the modal fullscreen.
        modalContentDiv.classList.remove('max-w-md', 'max-w-2xl', 'max-h-[90vh]');
        modalContentDiv.classList.add('modal-content--fullscreen');
    } else {
        // For all other steps (course/subject selection), use a smaller, standard size.
        modalContentDiv.classList.remove('modal-content--fullscreen');
        // NEW: Force mobile-like width (max-w-md) on all devices for a consistent look.
        // Show the default close button again
        const defaultCloseBtn = document.getElementById('closeCourseModalBtn');
        if (defaultCloseBtn) {
            defaultCloseBtn.style.display = 'block';
        }

        modalContentDiv.classList.remove('max-w-2xl');
        modalContentDiv.classList.add('max-w-md');
        modalContentDiv.classList.add('max-h-[90vh]');
    }

    content.innerHTML = '';
    content.scrollTop = 0;

    const wrapper = document.createElement('div');

    switch (courseModalState.step) {
        case 'groups': {
            const meta = nbFybMeta(courseModalState.major, courseData[courseModalState.major]);
            const groupsObj = courseData[courseModalState.major].groups;
            const gNames = Object.keys(groupsObj);
            const subCount = [...new Set(Object.values(groupsObj).flat().map(x => x.replace(/\s*\(.*?\)/g, '')))].length;
            const gPal = [['#e3ecfb', '#2f6bd8'], ['#e2f3e9', '#1e9e63'], ['#ede6fb', '#7c3aed'], ['#f8ecd8', '#c07b17']];
            const gIco = ['<circle cx="12" cy="12" r="2.2"/><ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(120 12 12)"/>', '<path d="M6 3c0 6 12 6 12 12M6 9c0 6 12 6 12 12M6 3c0 3 3 4.5 6 6M18 15c-3-1.5-6-3-6-6"/>', '<path d="M12 6c-2-1.8-5-2-8-1v13c3-1 6-.8 8 1 2-1.8 5-2 8-1V5c-3-1-6-.8-8 1z"/><path d="M12 6v13"/>', '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>'];
            const shell = document.createElement('div'); shell.className = 'nbc';
            shell.innerHTML = `
                <div class="nbc__head">
                    <span class="nbc__badge"><svg viewBox="0 0 24 24"><path d="M12 6c-2-1.8-5-2-8-1v13c3-1 6-.8 8 1 2-1.8 5-2 8-1V5c-3-1-6-.8-8 1z"/><path d="M12 6v13"/></svg></span>
                    <div><h3>${meta.tag}</h3><p>${subCount} subjects &nbsp;·&nbsp; ${gNames.length} group${gNames.length > 1 ? 's' : ''}</p></div>
                </div>
                <div class="nbc__mid">
                    <div class="nbc__intro"><h4>${courseModalState.major}</h4><p>Choose your stream or subject group to explore relevant books and resources.</p></div>
                    <div class="nbc__art">${meta.art}</div>
                </div>
                <div class="nbc__rows">
                    ${gNames.map((g, gi) => {
                        const side = (g.match(/\(([^)]+)\)/) || [])[1] || '';
                        const label = g.replace(/\s*\(.*?\)/g, '');
                        const subs = groupsObj[g].map(x => x.replace(/\s*\(.*?\)/g, '')).slice(0, 4);
                        const [bg, c] = gPal[gi % 4];
                        return `<button type="button" class="nbc__row"><i style="--bg:${bg};--c:${c}"><svg viewBox="0 0 24 24">${gIco[gi % 4]}</svg></i><span class="t"><b>${label}${side ? ` <em style="--bg:${bg};--c:${c}">${side}</em>` : ''}</b><small>${subs.join(', ')}${groupsObj[g].length > 4 ? ' &amp; more' : ''}</small></span><u><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></u></button>`;
                    }).join('')}
                </div>
                <div class="nbc__foot">
                    <span class="bm"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg></span>
                    <span class="tx"><b>Can't find your subject?</b><small>Request a book and we'll help you find it.</small></span>
                    <button type="button" class="nbc__req">Request a Book<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
                </div>`;
            wrapper.appendChild(shell);
            shell.querySelectorAll('.nbc__row').forEach((b, bi) => {
                b.onclick = preventDoubleClick(function () {
                    courseModalState.group = gNames[bi];
                    courseModalState.step = 'subjects';
                    renderCourseModal();
                });
            });
            shell.querySelector('.nbc__req').onclick = () => { ModalManager.close('courseModal'); document.getElementById('menuRequestBook')?.click(); };
            break;
        }
        case 'subjects': // This case is for selecting a subject within a group
            wrapper.appendChild(createBackButton(`Back to ${courseModalState.major}`, preventDoubleClick(() => {
                courseModalState.step = 'groups'; renderCourseModal();
            })));
            wrapper.appendChild(createTitle(courseModalState.group, isMobile));
            const flexSubjects = createCenteredFlexContainer();
            courseData[courseModalState.major].groups[courseModalState.group].forEach(sub => {
                const button = document.createElement('button');
                button.className = `bg-white h-auto min-h-[3rem] ${isMobile ? 'py-3 px-4 text-base' : 'py-2 px-6 text-md'} text-gray-800 border-2 border-gray-200 rounded-lg hover:bg-black hover:text-white hover:border-black button-animation`;
                button.textContent = sub;
                button.onclick = preventDoubleClick(function () {
                    courseModalState.subject = sub.split(' ')[0];
                    courseModalState.step = 'years';
                    renderCourseModal();
                });
                flexSubjects.appendChild(button);
            });
            wrapper.appendChild(flexSubjects);
            break;
        case 'years':
            wrapper.appendChild(createBackButton('Back to Subjects', preventDoubleClick(() => {
                courseModalState.step = 'subjects'; renderCourseModal();
            })));
            wrapper.appendChild(createTitle('Select Year', isMobile));
            const flexYears = createCenteredFlexContainer();
            const yearsForMajor = courseModalState.major.startsWith("Master") || courseModalState.major.startsWith("M.C.A") ? [1, 2] : [1, 2, 3];

            yearsForMajor.forEach(year => {
                const button = document.createElement('button');
                button.className = `bg-white ${isMobile ? 'h-14 w-28 text-lg' : 'h-12 w-24 text-lg'} border-2 border-gray-200 rounded-lg hover:bg-black hover:text-white hover:border-black button-animation`;
                button.textContent = `Year ${year}`;

                // --- UPDATED CLICK HANDLER (POPUP FIX) ---
                button.onclick = preventDoubleClick(() => {
                    // 1. Close the current menu so the popup is clearly visible
                    ModalManager.close('courseModal');

                    // 2. Trigger the clean black-white Out of Stock Popup
                    openOutOfStockPopup();

                    // --- HIDDEN CODE (Original Flow) ---
                    // To restore the book list later, uncomment lines below and remove the code above.
                    /* courseModalState.year = year;
                    courseModalState.step = 'books'; 
                    renderCourseModal();
                    */
                });
                // ----------------------------------------

                flexYears.appendChild(button);
            });
            wrapper.appendChild(flexYears);
            break;
        case 'books': // The main part of your request is implemented here
            const headerWrapper = document.createElement('div');
            // NEW: Unified header with title and close button
            headerWrapper.className = 'flex items-center justify-between pb-6 border-b';
            headerWrapper.innerHTML = `
                <h2 class="text-4xl font-bold font-playfair">Select Books</h2>
                <button id="closeBooksViewBtn" class="bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-all button-animation" aria-label="Close book selection">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            `;

            const scrollableContent = document.createElement('div');
            scrollableContent.className = 'p-6 md:p-8 overflow-y-auto flex-grow'; // This part will scroll

            scrollableContent.appendChild(headerWrapper);

            // NEW: Combined header with course info and sort dropdown
            const combinedHeader = document.createElement('div');
            combinedHeader.className = 'mt-4 mb-6 flex flex-wrap gap-4 justify-between items-center';
            combinedHeader.innerHTML = `
                <div class="flex items-center gap-4">
                    <div class="relative" role="navigation" aria-label="Sort books">
                        <select id="conditionSort" class="appearance-none bg-gray-100 border border-gray-200 text-gray-700 py-2 pl-3 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-white focus:border-black text-sm font-semibold">
                            <option value="All">Sort by: All</option>
                            <option value="New">Sort by: New</option>
                            <option value="Old">Sort by: Old</option>
                        </select>
                        <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700" aria-hidden="true">
                            <svg class="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                        </div>
                    </div>
                    <span class="inline-block bg-gray-100 border border-gray-200 text-gray-700 text-sm font-semibold py-2 pl-3 pr-3 rounded-lg leading-tight">${courseModalState.subject} - Year ${courseModalState.year}</span>
                </div>
            `;
            scrollableContent.appendChild(combinedHeader);
            // Set the dropdown to the current filter state
            combinedHeader.querySelector('#conditionSort').value = courseModalState.filters.condition;

            const yearData = booksDatabase[courseModalState.subject]?.[courseModalState.year] || {};
            const allBooksForYear = Object.values(yearData).flatMap(sem => sem.books || []);
            const totalBundlePrice = Object.values(yearData).reduce((acc, sem) => acc + (sem.bundlePrice || 0), 0);
            if (allBooksForYear.length > 1 && totalBundlePrice > 0) {
                const bundleCard = document.createElement('div');
                bundleCard.className = 'bg-gradient-to-br from-indigo-500 to-blue-600 p-6 md:p-8 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-white mb-8';
                bundleCard.innerHTML = `
                    <div class="flex items-center gap-5">
                        <div class="bg-white/20 p-3 rounded-lg">
                             <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
                        </div>
                        <div>
                            <h2 class="text-3xl font-bold font-playfair">Complete Year Bundle</h2>
                            <p class="mt-1 opacity-90">Get all prescribed books for Year ${courseModalState.year}!</p>
                        </div>
                    </div>
                    <div class="text-center mt-4 sm:mt-0">
                        <p class="text-3xl md:text-4xl font-black font-roboto">₹${totalBundlePrice}</p>
                        <button class="bundle-buy-btn mt-3 w-full sm:w-auto bg-yellow-400 text-slate-900 font-bold py-3 px-8 rounded-xl shadow-md hover:bg-yellow-300 transform hover:scale-105 transition-all duration-200">Buy Bundle</button>
                    </div>
                `;
                scrollableContent.appendChild(bundleCard);
                bundleCard.querySelector('.bundle-buy-btn').onclick = preventDoubleClick(() => handleBuy({ title: `Bundle for ${courseModalState.subject} Year ${courseModalState.year}`, price: totalBundlePrice, condition: 'Bundle', verified: true, author: 'Various', id: `bundle-${courseModalState.subject}-${courseModalState.year}` }));
            }

            const bookListContainer = document.createElement('div');
            const selectedCondition = courseModalState.filters.condition;
            const filteredBooks = allBooksForYear.filter(book => {
                if (selectedCondition === 'All') {
                    return true;
                }
                if (selectedCondition === 'New') {
                    return book.condition === 'New';
                }
                if (selectedCondition === 'Old') {
                    return ['Old', 'Okay', 'Good'].includes(book.condition);
                }
            });

            if (filteredBooks.length === 0) {
                bookListContainer.innerHTML = `<div class="text-center py-12"><p class="text-gray-500 text-lg">No books found for the selected criteria.</p></div>`
            } else {
                bookListContainer.className = 'grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8';
                filteredBooks.forEach(book => { // The 'book' variable is defined here
                    const bookCard = document.createElement('div');
                    bookCard.className = 'bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-200 flex flex-col transition-all duration-300 hover:shadow-2xl hover:-translate-y-1.5';

                    let starsHtml = '';
                    const fullStars = Math.floor(book.rating);
                    const halfStar = book.rating % 1 >= 0.5; // Not used in this design, but kept for future
                    for (let i = 0; i < 5; i++) {
                        const starSVG = `<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>`;
                        starsHtml += `<div class="${i < fullStars ? 'text-yellow-400' : 'text-slate-300'}">${starSVG}</div>`;
                    }
                    const ratingHtml = `<div class="flex items-center gap-2"><div class="flex items-center text-yellow-400">${starsHtml}</div><span class="font-bold text-slate-700 text-sm">${book.rating.toFixed(1)}</span></div>`;

                    const conditionHtml = `<div class="bg-indigo-100 text-gray-950 px-3 py-1 rounded-full font-semibold text-xs">${book.condition}</div>`;
                    const verifiedHtml = book.verified ? `<div class="inline-flex items-center gap-1.5 text-black text-sm font-semibold"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg><span>NEXBOOKVerified</span></div>` : '<div class="h-5"></div>';

                    bookCard.innerHTML = `
                        <div class="bg-slate-100 h-56 flex items-center justify-center p-4">
                            <h2 class="font-playfair text-3xl md:text-4xl font-bold text-slate-500 text-center">${book.title.split(' - ')[0]}</h2>
                        </div>
                        <div class="p-5 flex flex-col flex-grow">
                            <h3 class="font-playfair text-2xl font-bold text-slate-900">${book.title}</h3>
                            <p class="text-sm text-slate-500 mt-1">by ${book.author}</p>
                            <div class="flex justify-between items-center mt-4">${ratingHtml}${conditionHtml}</div>
                            <div class="mt-3">${verifiedHtml}</div>
                            <p class="font-roboto text-4xl font-black text-slate-900 mt-4">₹${book.price}</p>
                            <div class="mt-auto pt-5 grid grid-cols-2 gap-3">
                                <button class="buy-now-btn w-full bg-red-500 text-white font-bold py-3 px-5 rounded-lg shadow-md hover:bg-red-600 transition-colors duration-200">Buy Now</button>
                                <button class="add-to-backpack-btn w-full bg-orange-500 text-white font-bold py-3 px-5 rounded-lg shadow-md hover:bg-orange-600 transition-colors duration-200">Add to Backpack</button>
                            </div>
                        </div>`;

                    bookCard.querySelector('.buy-now-btn').onclick = preventDoubleClick(() => handleBuy(book));
                    bookCard.querySelector('.add-to-backpack-btn').onclick = preventDoubleClick(() => addToBackpack(book));
                    bookListContainer.appendChild(bookCard);
                });
            }
            scrollableContent.appendChild(bookListContainer);

            // Assemble the final structure
            wrapper.appendChild(scrollableContent);
            break;
    }

    content.appendChild(wrapper);

    // Add event listener for the new close button in the books view
    const closeBooksBtn = document.getElementById('closeBooksViewBtn');
    if (closeBooksBtn) {
        closeBooksBtn.addEventListener('click', () => ModalManager.close('courseModal'));
    }

    if (courseModalState.step === 'books') {
        // NEW: Event listener for the new sort dropdown
        const sortDropdown = document.getElementById('conditionSort');
        sortDropdown.addEventListener('change', (e) => {
            courseModalState.filters.condition = e.target.value;
            renderCourseModal(); // Re-render the view with the new filter
        });
    }
}

function handleBuy(book) {
    // CRITICAL FIX: Save scroll position before modal changes
    const scrollY = window.scrollY;

    // DON'T close the course modal, so the popup overlays gracefully!
    // ModalManager.close('courseModal');

    // Show clean black-white popup instead of checkout form
    openOutOfStockPopup();
}

function renderCheckoutModal(book) {
    // Show clean black-white popup instead of checkout form
    openOutOfStockPopup();
    return; // Don't render the form - exit early

    // Original form code kept but unreachable (hidden)
    const getNextDeliveryDates = () => {
        const dates = []; let today = new Date();
        for (let i = 0; i < 14 && dates.length < 2; i++) {
            let nextDate = new Date(today); nextDate.setDate(today.getDate() + i);
            const day = nextDate.getDay(); if (day === 1 || day === 4) { dates.push(nextDate.toDateString()); }
        } return dates;
    };
    const deliveryDates = getNextDeliveryDates();
    checkoutModalContent.innerHTML = `
        <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 md:backdrop-blur-md z-10">
            <h2 class="text-2xl font-bold">Secure Your Item</h2>
            <button id="closeCheckoutBtn" class="bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-all button-animation" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </div> 
        <div class="flex-grow p-8 overflow-y-auto">
            <p class="text-center text-gray-600 mb-8">Fill in your details to complete the order</p>
             <form id="checkoutForm" class="grid md:grid-cols-2 gap-x-12 gap-y-8">
                <div class="space-y-6 md:border-r md:pr-12"><h3 class="text-xl font-bold">Order Summary</h3>
                    <div class="bg-gray-50 border rounded-xl p-4 space-y-2"><h4 class="font-bold text-lg">${book.title}</h4><p class="text-sm text-gray-500">by ${book.author || 'N/A'}</p></div> 
                    <div class="space-y-2 border-t pt-4"><div class="flex justify-between"><span>Item Price</span><span>₹${book.price}</span></div><div class="flex justify-between items-center"><span>Delivery Charges</span><div><span class="line-through text-gray-500 mr-2">₹70</span><span class="text-green-600 font-bold">FREE</span></div></div><div class="flex justify-between font-bold text-lg border-t pt-2 mt-2"><span>Total Amount</span><span>₹${book.price}</span></div></div>
                </div>
                <div class="space-y-4">
                    <div><label class="font-semibold text-gray-700">Full Name</label><input name="fullName" required placeholder="Enter your full name" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black" autocomplete="name"/></div>
                    <div><label class="font-semibold text-gray-700">Phone Number / WhatsApp</label><input name="phone" required placeholder="For delivery updates" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"/></div>
                    <div><label class="font-semibold text-gray-700">Email Address</label><input name="email" type="email" required placeholder="For order confirmation" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"/></div>
                    <div><label class="font-semibold text-gray-700">Quantity</label><input name="quantity" type="number" required placeholder="e.g. 1" value="1" min="1" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"/></div> 
                    <div><label class="font-semibold text-gray-700">Delivery Location (College)</label><select name="deliveryLocation" class="w-full p-2 border border-gray-300 rounded-md"><option>Library Entrance</option><option>Cafeteria</option><option>Main Gate</option></select></div>
                    <div><label class="font-semibold text-gray-700">Delivery Date</label><div class="grid grid-cols-2 gap-4">${deliveryDates.map(date => `<label class="flex-1"><input type="radio" name="deliveryDate" value="${date}" required class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-black cursor-pointer">${date}</div></label>`).join('')}</div></div>
                    <div><label class="font-semibold text-gray-700">Payment Method</label><div class="grid grid-cols-2 gap-4"><label class="flex-1"><input type="radio" name="paymentMethod" value="POD" checked class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-black cursor-pointer">Pay on Delivery</div></label><label class="flex-1"><input type="radio" name="paymentMethod" value="Online" class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-black cursor-pointer">Pay Online</div></label></div></div>
                    <div class="pt-4 space-y-2"><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I confirm the details are correct.</label><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I agree to NEXBOOK’s safety & privacy guidelines.</label></div>
                    <button type="submit" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Place Order Now</button>
                    <button type="button" id="addToBackpackBtnCheckout" class="w-full h-12 mt-3 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-lg font-semibold flex items-center justify-center button-animation">Add to Backpack</button>
                </div>
            </form>
        </div>`;

    document.getElementById('addToBackpackBtnCheckout').onclick = preventDoubleClick(function () {
        addToBackpack(book);
    });

    // Removed old form handler - Firebase handler will take over
    // document.getElementById('checkoutForm').onsubmit = preventDoubleClick((e) => { ... });
}

function renderSyllabusModal() {
    const syllabusContent = document.getElementById('syllabusContent');
    if (!syllabusContent) return;
    let content = '';
    for (const category in syllabusData) {
        content += `<div class="mb-8"><h3 class="text-2xl font-bold mb-4 border-b pb-2">${category}</h3><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">`;
        for (const subject in syllabusData[category]) {
            content += `<a href="${syllabusData[category][subject]}" target="_blank" class="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors button-animation"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-black flex-shrink-0"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg><span class="font-semibold">${subject}</span></a>`;
        }
        content += `</div></div>`;
    }
    syllabusContent.innerHTML = content;
}

function renderPyqModal() {
    const pyqContent = document.getElementById('pyqContent');
    if (!pyqContent) return;
    let content = '<div class="p-6"><button onclick="openUnifiedModal(\'pyq\')" class="w-full py-4 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-gray-900 hover:to-blue-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg><span>Browse Previous Year Questions</span></button></div>';
    pyqContent.innerHTML = content;
}

// Helper functions to hide/show mobile navbar
function hideMobileNav() {
    const mobileNav = document.getElementById('mobile-nav');
    if (mobileNav) {
        mobileNav.style.display = 'none';
    }
}

function showMobileNav() {
    const mobileNav = document.getElementById('mobile-nav');
    if (mobileNav) {
        mobileNav.style.display = '';
    }
}

// Open Degree Modal for PYQ
// Unified Multi-Step Modal with Tabs and Filtering
let unifiedModalState = {
    activeTab: 'pyq', // 'pyq', 'notes', 'assignments', 'practicals'
    selectedDegree: null,
    selectedSubject: null,
    filterText: ''
};

const HEAVY_STUDY_DATA_SRC = './study-material-heavy-data.js';
let heavyStudyDataPromise = null;
let heavyStudyDataLoaded = false;

function applyHeavyStudyData(payload = {}) {
    if (payload.studyMaterialNestedData && typeof payload.studyMaterialNestedData === 'object') {
        studyMaterialNestedData = payload.studyMaterialNestedData;
        backfillStudyMaterialWithBase();
    }

    if (payload.mathematicsNotesData && typeof payload.mathematicsNotesData === 'object') {
        mathematicsNotesData = payload.mathematicsNotesData;
        notesData["B.Sc. (Bachelor of Science)"]["Mathematics"] = mathematicsNotesData;
    }

    if (payload.physicsNotesData && typeof payload.physicsNotesData === 'object') {
        physicsNotesData = payload.physicsNotesData;
        notesData["B.Sc. (Bachelor of Science)"]["Physics"] = physicsNotesData;
    }

    if (payload.psychologyPracticalsData && typeof payload.psychologyPracticalsData === 'object') {
        psychologyPracticalsData = payload.psychologyPracticalsData;
        practicalsData["B.Sc. (Bachelor of Science)"]["Psychology"] = psychologyPracticalsData;
        practicalsData["B.A. (Bachelor of Arts)"]["Psychology"] = psychologyPracticalsData;
    }
}

async function ensureHeavyStudyDataLoaded(tab = 'pyq') {
    if (tab === 'other' || heavyStudyDataLoaded) return;

    if (!heavyStudyDataPromise) {
        heavyStudyDataPromise = new Promise((resolve, reject) => {
            const existing = document.querySelector('script[data-heavy-study-data="true"]');
            if (existing) {
                existing.addEventListener('load', () => resolve(), { once: true });
                existing.addEventListener('error', () => reject(new Error('Failed to load heavy study data script')), { once: true });
                return;
            }

            const script = document.createElement('script');
            script.src = HEAVY_STUDY_DATA_SRC;
            script.defer = true;
            script.dataset.heavyStudyData = 'true';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Failed to load ${HEAVY_STUDY_DATA_SRC}`));
            document.head.appendChild(script);
        }).then(() => {
            const payload = window.NEXBOOK_LAZY_STUDY_DATA;
            if (!payload) throw new Error('Heavy study payload missing after script load');
            applyHeavyStudyData(payload);
            heavyStudyDataLoaded = true;
        });
    }

    try {
        await heavyStudyDataPromise;
    } catch (error) {
        console.error('Failed to lazy-load heavy study data:', error);
        showToast('Study material data could not load. Please retry.', true);
        throw error;
    }
}

window.openUnifiedModal = function (tab = 'pyq', fromHistory = false) {
    // STEP 1: Update state immediately (synchronous, zero-cost)
    unifiedModalState.activeTab = tab;
    unifiedModalState.selectedDegree = null;
    unifiedModalState.selectedSubject = null;
    unifiedModalState.filterText = '';

    let modal = document.getElementById('unifiedStudyModal');
    if (!modal) {
        // Save current scroll position WITHOUT scrolling
        window.modalScrollY = window.scrollY;

        // STEP 2: Create & append modal shell instantly — visible to user immediately
        modal = document.createElement('div');
        modal.id = 'unifiedStudyModal';
        modal.className = 'fixed inset-0 bg-black/40 backdrop-blur-sm flex items-end md:items-center justify-center z-[60] p-0 md:p-4 overflow-hidden';
        modal.style.cssText = 'background-color: rgba(0,0,0,0.4);';
        // Show a full-screen, minimalist blur loader (Apple style) instead of a small box while content loads
        modal.innerHTML = `<div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-[70]" style="background: rgba(255, 255, 255, 0.4); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); gap: 14px; width: 100vw; height: 100vh;">
            <div class="animate-spin" style="width: 44px; height: 44px; border: 4px solid #e5e7eb; border-top-color: #000000; border-radius: 50%; box-sizing: border-box;"></div>
            <span style="font-size: 14px; font-weight: 600; color: #000000; letter-spacing: 0.02em;">Loading...</span>
        </div>`;
        modal.onclick = function (e) {
            if (e.target === modal) {
                closeUnifiedModal();
            }
        };
        document.body.appendChild(modal);

        // Push state to history ONLY if not coming from popstate
        if (!fromHistory) {
            history.pushState(
                {
                    type: 'unifiedModal',
                    tab: tab,
                    scrollY: window.scrollY
                },
                '',
                window.location.pathname + window.location.search
            );
        }
    }

    // Apple-style freeze without jump (synchronous)
    openModalWithFreeze();

    // STEP 3: Defer all heavy data loading + DOM rendering to the next task
    // This lets the tap animation and modal backdrop paint first
    setTimeout(async () => {
        await ensureHeavyStudyDataLoaded(tab);
        renderUnifiedModal();
    }, 0);
};

function getDataForTab(tab) {
    switch (tab) {
        case 'pyq': return pyqData;
        case 'notes': return notesData;
        case 'assignments': return assignmentsData;
        case 'practicals': return practicalsData;
        case 'other': return {}; // Placeholder for now
        default: return {};
    }
}

function getColorScheme(tab) {
    switch (tab) {
        case 'pyq': return { from: 'blue-500', to: 'blue-600', light: 'blue-50', hover: 'blue-100', border: 'blue-300', text: 'blue-600' };
        case 'notes': return { from: 'green-500', to: 'green-600', light: 'green-50', hover: 'green-100', border: 'green-300', text: 'green-600' };
        case 'assignments': return { from: 'purple-500', to: 'purple-600', light: 'purple-50', hover: 'purple-100', border: 'purple-300', text: 'purple-600' };
        case 'practicals': return { from: 'orange-500', to: 'orange-600', light: 'orange-50', hover: 'orange-100', border: 'orange-300', text: 'orange-600' };
        case 'other': return { from: 'red-500', to: 'red-600', light: 'red-50', hover: 'red-100', border: 'red-300', text: 'red-600' };
        default: return { from: 'gray-500', to: 'gray-600', light: 'gray-50', hover: 'gray-100', border: 'gray-300', text: 'gray-600' };
    }
}

function getTabTitle(tab) {
    switch (tab) {
        case 'pyq': return 'Previous Year Questions';
        case 'notes': return 'Notes';
        case 'assignments': return 'Assignments';
        case 'practicals': return 'Practicals';
        case 'other': return 'Other Resources';
        default: return 'Study Materials';
    }
}

// Helper function: Flatten nested data structure into searchable database
function getSearchableDatabase(activeTab) {
    let flatData = [];
    const data = getDataForTab(activeTab);

    if (activeTab === 'other') {
        // Parse OTHER_RESOURCES_DATA HTML
        flatData = parseOtherResourcesHTML(OTHER_RESOURCES_DATA);
    } else {
        // Flatten nested structure: Degree → Subject → Semester → Files
        for (const degree in data) {
            for (const subject in data[degree]) {
                const subjectData = data[degree][subject];
                if (typeof subjectData === 'object' && !subjectData.url) {
                    // Has semester structure
                    for (const semester in subjectData) {
                        const files = subjectData[semester];
                        if (Array.isArray(files)) {
                            files.forEach(file => {
                                flatData.push({
                                    degree,
                                    subject,
                                    semester,
                                    name: file.name,
                                    url: file.url,
                                    searchText: `${degree} ${subject} ${semester} ${file.name}`.toLowerCase()
                                });
                            });
                        }
                    }
                } else if (typeof subjectData === 'string') {
                    // Direct URL (no semester)
                    flatData.push({
                        degree,
                        subject,
                        semester: '',
                        name: subject,
                        url: subjectData,
                        searchText: `${degree} ${subject}`.toLowerCase()
                    });
                }
            }
        }
    }

    return flatData;
}

function parseOtherResourcesHTML(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');
    const links = doc.querySelectorAll('a');
    const results = [];

    links.forEach(link => {
        const spans = link.querySelectorAll('span');
        const nameEl = spans[0];
        const catEl = spans[1];
        const name = nameEl ? nameEl.textContent.trim() : link.textContent.trim();
        const category = catEl ? catEl.textContent.trim() : '';
        const url = link.getAttribute('href');
        if (name && url) {
            results.push({
                degree: 'Other Resources',
                subject: category,
                semester: '',
                name: name,
                url: url,
                category: category,
                searchText: `${name} ${category}`.toLowerCase()
            });
        }
    });

    return results;
}

// Helper function: Fuzzy multi-word search
function getSmartResults(query, dataset) {
    if (!query || query.trim() === '') return [];

    const keywords = query.toLowerCase().trim().split(/\s+/);

    return dataset.filter(item => {
        // All keywords must match
        return keywords.every(keyword => item.searchText.includes(keyword));
    });
}

const NBM_PAL = [['#e3ecfb','#2f6bd8'],['#e2f3e9','#1e9e63'],['#ede6fb','#7c3aed'],['#fde8e8','#d64545'],['#f8ecd8','#c07b17'],['#dcf0ee','#0f766e']];
const NBM_ICONS = [
    '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    '<path d="M12 6c-2-1.8-5-2-8-1v13c3-1 6-.8 8 1 2-1.8 5-2 8-1V5c-3-1-6-.8-8 1z"/><path d="M12 6v13"/>',
    '<path d="M8 6l-5 6 5 6M16 6l5 6-5 6"/>',
    '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
    '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19c3-5 6-8 10-10"/>'];
function nbmIcon(i) { const [bg, c] = NBM_PAL[i % 6]; return `<span class="nbm-ico" style="--bg:${bg};--c:${c}"><svg viewBox="0 0 24 24">${NBM_ICONS[i % 6]}</svg></span>`; }
window.nbmSemFilter = function (btn, sem) {
    document.querySelectorAll('.nbm-chips button').forEach((b) => b.classList.toggle('nbm-on', b === btn));
    document.querySelectorAll('.nbm-sem').forEach((sec) => { sec.style.display = (sem === 'all' || sec.dataset.sem === sem) ? '' : 'none'; });
};
function renderUnifiedModal() {
    const modal = document.getElementById('unifiedStudyModal');
    if (!modal) return;

    const { activeTab, selectedDegree, selectedSubject, filterText } = unifiedModalState;

    // Check if user is searching
    const isSearching = filterText.trim() !== '';
    const flatDatabase = isSearching ? getSearchableDatabase(activeTab) : [];
    const searchResults = isSearching ? getSmartResults(filterText, flatDatabase) : [];

    const data = getDataForTab(activeTab);
    const colors = getColorScheme(activeTab);
    const title = getTabTitle(activeTab);

    let contentHtml = '';
    let breadcrumb = title;

    // SMART SEARCH MODE: Show unified search results
    if (isSearching) {
        breadcrumb = `${title} - Search Results`;

        let iconColor = '';
        if (activeTab === 'pyq') iconColor = '#3b82f6';
        else if (activeTab === 'notes') iconColor = '#FF9500';
        else if (activeTab === 'assignments') iconColor = '#34C759';
        else if (activeTab === 'practicals') iconColor = '#AF52DE';
        else if (activeTab === 'other') iconColor = '#EF4444';

        contentHtml = `
            <div class="flex flex-col h-full">
                <div class="flex-shrink-0 px-6 pt-6 pb-4">
                    <div class="relative">
                        <div class="relative flex items-center gap-3 px-4 py-3 bg-white rounded-[16px] border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-250">
                            <svg id="searchIconBtn" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 flex-shrink-0 cursor-pointer hover:text-black transition-colors" style="cursor: pointer;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <input 
                                type="text" 
                                id="smartSearchInput" 
                                placeholder="Smart Search - Type anything..." 
                                value="${filterText}"
                                autocomplete="off"
                                spellcheck="false"
                                inputmode="text"
                                enterkeyhint="search"
                                style="direction: ltr; text-align: left; unicode-bidi: bidi-override;"
                                class="flex-1 bg-transparent border-0 outline-none text-[15px] font-normal text-black placeholder-gray-400">
                            <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-gray-800 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-6 pb-6">
                    ${searchResults.length > 0 ? `
                        <div class="mb-4">
                            <p class="text-sm text-gray-500">Found ${searchResults.length} result${searchResults.length !== 1 ? 's' : ''}</p>
                        </div>
                        <div class="space-y-3">
                            ${searchResults.map(result => `
                                <a href="${result.url}" target="_self"
                                    class="group flex flex-col gap-2 p-5 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_10px_28px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_30px_rgba(0,0,0,0.12)] hover:-translate-y-[3px] transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]">
                                    <div class="flex items-center gap-4">
                                        <div class="w-12 h-12 rounded-full bg-[#F2F2F7] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-[250ms]">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                                        </div>
                                        <div class="flex-1">
                                            <h4 class="font-semibold text-[15px] text-black">${result.name}</h4>
                                            <p class="text-[13px] text-gray-500 mt-1">
                                                ${result.degree}${result.subject ? ' → ' + result.subject : ''}${result.semester ? ' → ' + result.semester : ''}
                                            </p>
                                        </div>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 flex-shrink-0"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                                    </div>
                                </a>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="flex flex-col items-center justify-center py-16">
                            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="text-gray-300 mb-4"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <p class="text-gray-400 text-[15px]">No results found for "${filterText}"</p>
                            <p class="text-gray-400 text-[13px] mt-2">Try different keywords</p>
                        </div>
                    `}
                </div>
            </div>`;
    }
    // NORMAL MODE: Standard step-by-step navigation
    else if (activeTab === 'other') {
        breadcrumb = 'Other Resources';
        const otherItems = parseOtherResourcesHTML(OTHER_RESOURCES_DATA);
        const filteredOther = otherItems.filter(it => it.searchText.includes(filterText.toLowerCase()));
        contentHtml = `
            <div class="flex flex-col h-full">
                <div class="flex-shrink-0 px-6 pt-6 pb-4">
                    <div class="relative">
                        <div class="relative flex items-center gap-3 px-4 py-3 bg-white rounded-[16px] border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-250">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 flex-shrink-0"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <input
                                type="text"
                                id="smartSearchInput"
                                placeholder="Smart Search - Type anything..."
                                value="${filterText}"
                                autocomplete="off"
                                spellcheck="false"
                                inputmode="text"
                                enterkeyhint="search"
                                style="direction: ltr; text-align: left; unicode-bidi: bidi-override;"
                                class="flex-1 bg-transparent border-0 outline-none text-[15px] font-normal text-black placeholder-gray-400">
                            <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-gray-800 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-6 pb-6">
                    <div class="nbm-h"><h4>Other Resources</h4><p>${filteredOther.length} resource${filteredOther.length !== 1 ? 's' : ''} available</p></div>
                    <div class="space-y-3">
                        ${filteredOther.map(item => `
                        <div class="nbm-file">
                            <span class="nbm-pdf"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg><b>PDF</b></span>
                            <a href="${item.url}" target="_self" class="pdf-link nbm-file__txt">
                                <h4>${item.name}</h4>
                                <p class="nbm-meta">${item.category || 'Other Resources'} &nbsp;·&nbsp; PDF</p>
                            </a>
                            <a href="${item.url}" target="_self" class="pdf-link nbm-view">View PDF <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
                        </div>`).join('')}
                    </div>
                    ${filteredOther.length === 0 ? '<p class="text-center text-gray-400 mt-8 text-[15px]">No resources found</p>' : ''}
                </div>
            </div>`;
    }
    // Step 1: Degree Selection (with Smart Search) for other tabs
    else if (!selectedDegree) {
        const degrees = Object.keys(data);
        const filteredDegrees = degrees.filter(d => d.toLowerCase().includes(filterText.toLowerCase()));

        contentHtml = `
            <div class="flex flex-col h-full">
                <div class="flex-shrink-0 px-6 pt-6 pb-4">
                    <div class="relative">
                        <div class="relative flex items-center gap-3 px-4 py-3 bg-white rounded-[16px] border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-250">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 flex-shrink-0"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <input 
                                type="text" 
                                id="smartSearchInput" 
                                placeholder="Smart Search - Type anything..." 
                                value="${filterText}"
                                autocomplete="off"
                                spellcheck="false"
                                inputmode="text"
                                enterkeyhint="search"
                                style="direction: ltr; text-align: left; unicode-bidi: bidi-override;"
                                class="flex-1 bg-transparent border-0 outline-none text-[15px] font-normal text-black placeholder-gray-400">
                            <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-gray-800 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-6 pb-6">
                    <div class="nbm-h"><h4>Choose Your Course</h4><p>Select your course to explore ${title.toLowerCase()} and study materials.</p></div>
                    <div class="space-y-3">
                    ${filteredDegrees.map((degree, nbmI) => {
            let iconColor = '';
            let borderColor = '';
            if (activeTab === 'pyq') {
                iconColor = '#3b82f6';
                borderColor = 'border-l-[3px] border-l-[#3b82f6]';
            } else if (activeTab === 'notes') {
                iconColor = '#FF9500';
                borderColor = 'border-l-[3px] border-l-[#FF9500]';
            } else if (activeTab === 'assignments') {
                iconColor = '#34C759';
                borderColor = 'border-l-[3px] border-l-[#34C759]';
            } else if (activeTab === 'practicals') {
                iconColor = '#AF52DE';
                borderColor = 'border-l-[3px] border-l-[#AF52DE]';
            } else if (activeTab === 'other') {
                // Fallback color for 'other' if it ever gets here
                iconColor = '#EF4444'; // red-500
                borderColor = 'border-l-[3px] border-l-[#EF4444]';
            }
            return `
                        <button onclick="selectDegree('${degree.replace(/'/g, "\\'")}')" class="nbm-row">
                            ${nbmIcon(nbmI)}
                            <span class="nbm-row__txt"><h3>${degree}</h3><p>Explore subjects and ${title.toLowerCase()}</p></span>
                            <svg class="nbm-chev" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>
                        </button>
                    `}).join('')}
                    </div>
                    ${filteredDegrees.length === 0 ? '<p class="text-center text-gray-400 mt-8 text-[15px]">No programs found</p>' : ''}
                </div>
            </div>`;
    } else if (activeTab !== 'other') { // Only run these steps if not 'other'
        // Step 2: Subject Selection (with Smart Search)
        if (!selectedSubject) {
            const subjects = Object.keys(data[selectedDegree] || {});
            const filteredSubjects = subjects.filter(s => s.toLowerCase().includes(filterText.toLowerCase()));
            breadcrumb = `${selectedDegree} > ${title}`;

            contentHtml = `
            <div class="flex flex-col h-full">
                <div class="flex-shrink-0 px-6 pt-6 pb-4">
                    <div class="relative">
                        <div class="relative flex items-center gap-3 px-4 py-3 bg-white rounded-[16px] border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-250">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 flex-shrink-0"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <input 
                                type="text" 
                                id="smartSearchInput" 
                                placeholder="Smart Search - Type anything..." 
                                value="${filterText}"
                                autocomplete="off"
                                spellcheck="false"
                                inputmode="text"
                                enterkeyhint="search"
                                style="direction: ltr; text-align: left; unicode-bidi: bidi-override;"
                                class="flex-1 bg-transparent border-0 outline-none text-[15px] font-normal text-black placeholder-gray-400">
                            <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-gray-800 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-6 pb-6">
                    <div class="nbm-h"><h4>Choose Your Subject</h4><p>Select a subject to view semester-wise ${title.toLowerCase()}.</p></div>
                    <div class="space-y-3">
                    ${filteredSubjects.map((subject, nbmI) => {
                const subjectData = data[selectedDegree][subject];
                let iconColor = '';
                let borderColor = '';
                if (activeTab === 'pyq') {
                    iconColor = '#3b82f6';
                    borderColor = 'border-l-[3px] border-l-[#3b82f6]';
                } else if (activeTab === 'notes') {
                    iconColor = '#FF9500';
                    borderColor = 'border-l-[3px] border-l-[#FF9500]';
                } else if (activeTab === 'assignments') {
                    iconColor = '#34C759';
                    borderColor = 'border-l-[3px] border-l-[#34C759]';
                } else if (activeTab === 'practicals') {
                    iconColor = '#AF52DE';
                    borderColor = 'border-l-[3px] border-l-[#AF52DE]';
                } else if (activeTab === 'other') {
                    iconColor = '#EF4444';
                    borderColor = 'border-l-[3px] border-l-[#EF4444]';
                }

                // Check if subject has data and nested structure
                const hasNestedData = subjectData && typeof subjectData === 'object' && !subjectData.url && Object.keys(subjectData).length > 0;

                if (hasNestedData) {
                    const nbmSems = Object.keys(subjectData).length;
                    const nbmCount = Object.values(subjectData).reduce((a, f) => a + (Array.isArray(f) ? f.length : 0), 0);
                    return `
                                <button onclick="selectSubject('${subject.replace(/'/g, "\\'")}')" class="nbm-row">
                                    ${nbmIcon(nbmI)}
                                    <span class="nbm-row__txt"><h4>${subject}</h4><p class="nbm-meta"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 9h18"/></svg>${nbmSems} Semester${nbmSems > 1 ? 's' : ''} &nbsp;·&nbsp; ${nbmCount} ${title}</p></span>
                                    <svg class="nbm-chev" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>
                                </button>`;
                } else {
                    return `
                                <a href="${subjectData}" target="_self" class="nbm-row">
                                    ${nbmIcon(nbmI)}
                                    <span class="nbm-row__txt"><h4>${subject}</h4><p>Open resource</p></span>
                                    <svg class="nbm-chev" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>
                                </a>`;
                }
            }).join('')}
                    </div>
                    ${filteredSubjects.length === 0 ? '<p class="text-center text-gray-400 mt-8 text-[15px]">No subjects found</p>' : ''}
                </div>
            </div>`;
        } else {
            // Step 3: Semester/Files Display (with Smart Search + semester filter dropdown)
            const subjectData = data[selectedDegree][selectedSubject];
            const semesters = Object.keys(subjectData || {});
            breadcrumb = `${selectedDegree} > ${selectedSubject} > ${title}`;

            contentHtml = `
            <div class="flex flex-col h-full">
                <div class="flex-shrink-0 px-6 pt-6 pb-4">
                    <div class="relative">
                        <div class="relative flex items-center gap-3 px-4 py-3 bg-white rounded-[16px] border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-250">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 flex-shrink-0"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <input 
                                type="text" 
                                id="smartSearchInput" 
                                placeholder="Smart Search - Type anything..." 
                                value="${filterText}"
                                autocomplete="off"
                                spellcheck="false"
                                inputmode="text"
                                enterkeyhint="search"
                                style="direction: ltr; text-align: left; unicode-bidi: bidi-override;"
                                class="flex-1 bg-transparent border-0 outline-none text-[15px] font-normal text-black placeholder-gray-400">
                            <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-gray-800 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-6 pb-6">
                    <div class="nbm-chips"><button class="nbm-on" onclick="nbmSemFilter(this,'all')">All</button>${semesters.map((sm) => `<button onclick="nbmSemFilter(this,'${sm.replace(/'/g, "\\'")}')">${sm}</button>`).join('')}</div>
                    <div class="space-y-4">`;

            const filteredSemesters = semesters;
            filteredSemesters.forEach(semester => {
                const files = subjectData[semester];
                let iconColor = '';
                if (activeTab === 'pyq') iconColor = '#3b82f6';
                else if (activeTab === 'notes') iconColor = '#FF9500';
                else if (activeTab === 'assignments') iconColor = '#34C759';
                else if (activeTab === 'practicals') iconColor = '#AF52DE';

                if (Array.isArray(files) && files.length > 0) {
                    contentHtml += `
                    <div class="mb-6 nbm-sem" data-sem="${semester}">
                        <div class="nbm-semhead"><h5>${semester}</h5><span>${files.length} Resource${files.length > 1 ? 's' : ''}</span></div>
                        <div class="space-y-3">`;

                    files.forEach(file => {
                        // Define current context for sharing
                        const currentDegree = unifiedModalState.selectedDegree || 'General';
                        const currentSubject = unifiedModalState.selectedSubject || 'General';
                        const currentType = unifiedModalState.activeTab; // pyq, notes, etc.

                        contentHtml += `
                        <div class="nbm-file">
                            <span class="nbm-pdf"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg><b>PDF</b></span>
                            <a href="${file.url}" target="_self" class="pdf-link nbm-file__txt">
                                <h4>${file.name}</h4>
                                <p class="nbm-meta">${currentDegree.replace(/\s*\(.*?\)/g, '')} &nbsp;·&nbsp; ${semester} &nbsp;·&nbsp; PDF</p>
                            </a>
                            <button onclick="window.shareResource('${file.name.replace(/'/g, "\\'")}', '${currentType}', '${currentDegree}', '${currentSubject}')" class="nbm-share" title="Share this resource">
                                <svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>Share
                            </button>
                            <a href="${file.url}" target="_self" class="pdf-link nbm-view">View PDF <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
                        </div>`;
                    });

                    contentHtml += `</div></div>`;
                }
            });

            contentHtml += `</div></div></div>`;
        }
    }

    const hasBack = selectedDegree !== null;

    // Premium Apple-Style Gradient with extended range for smooth RTL sliding
    let headerGradient = '';
    let buttonBgClass = 'bg-white/90';
    if (activeTab === 'pyq') {
        headerGradient = 'background: linear-gradient(to right, #1e40af 0%, #3b82f6 25%, #6366f1 50%, #3b82f6 75%, #1e40af 100%);';
    } else if (activeTab === 'notes') {
        headerGradient = 'background: linear-gradient(to right, #c2410c 0%, #f97316 25%, #ef4444 50%, #f97316 75%, #c2410c 100%);';
    } else if (activeTab === 'assignments') {
        headerGradient = 'background: linear-gradient(to right, #15803d 0%, #34C759 25%, #10b981 50%, #34C759 75%, #15803d 100%);';
    } else if (activeTab === 'practicals') {
        headerGradient = 'background: linear-gradient(to right, #7e22ce 0%, #AF52DE 25%, #ec4899 50%, #AF52DE 75%, #7e22ce 100%);';
    } else if (activeTab === 'other') {
        headerGradient = 'background: linear-gradient(to right, #b91c1c 0%, #ef4444 25%, #f87171 50%, #ef4444 75%, #b91c1c 100%);';
    }

    modal.innerHTML = `
        <div class="nbm-shell bg-[#F5F5F7] w-full h-full md:h-screen flex flex-col" onclick="event.stopPropagation()">
            <div class="flex-shrink-0 modal-header-gradient nbm-head">
                <div class="nbm-top">
                    <span class="nbm-step">Step ${!selectedDegree || activeTab === 'other' ? 1 : !selectedSubject ? 2 : 3}</span>
                    <b>${activeTab === 'other' ? 'Other Resources' : !selectedDegree ? 'Choose Course' : !selectedSubject ? 'Choose Subject' : 'Choose Semester'}</b>
                    <span class="nbm-actions">
                        <button onclick="openUploadForm()" class="upload-pill-light nbm-upload" aria-label="Upload PDF">Upload PDF</button>
                        <button onclick="closeUnifiedModal()" class="nbm-x" aria-label="Close"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                    </span>
                </div>
                ${hasBack ? `<div class="nbm-crumbs"><button onclick="goBack()" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 18l-6-6 6-6"/></svg></button>${[selectedDegree ? selectedDegree.replace(/\s*\(.*?\)/g, '') : null, selectedSubject, title].filter(Boolean).map((c, ci, arr) => `<i class="${ci === arr.length - 1 ? '' : 'lnk'}">${c}</i>`).join('<em>›</em>')}</div>` : ''}
                <div class="flex gap-1.5 nbm-tabs no-scrollbar">
                    ${(() => {
            const tabs = [];
            if (pyqData && (!selectedDegree || (pyqData[selectedDegree] && (!selectedSubject || pyqData[selectedDegree][selectedSubject])))) {
                tabs.push(`<button onclick="switchTab('pyq')" class="nbm-tab ${activeTab === 'pyq' ? 'nbm-on' : ''}">PYQ</button>`);
            }
            if (notesData && (!selectedDegree || (notesData[selectedDegree] && (!selectedSubject || notesData[selectedDegree][selectedSubject])))) {
                tabs.push(`<button onclick="switchTab('notes')" class="nbm-tab ${activeTab === 'notes' ? 'nbm-on' : ''}">Notes</button>`);
            }
            if (assignmentsData && (!selectedDegree || (assignmentsData[selectedDegree] && (!selectedSubject || assignmentsData[selectedDegree][selectedSubject])))) {
                tabs.push(`<button onclick="switchTab('assignments')" class="nbm-tab ${activeTab === 'assignments' ? 'nbm-on' : ''}">Assignments</button>`);
            }
            if (practicalsData && (!selectedDegree || (practicalsData[selectedDegree] && (!selectedSubject || practicalsData[selectedDegree][selectedSubject])))) {
                tabs.push(`<button onclick="switchTab('practicals')" class="nbm-tab ${activeTab === 'practicals' ? 'nbm-on' : ''}">Practicals</button>`);
            }
            return tabs.join('');
        })()}
                    ${(() => {
            const otherTabActive = activeTab === 'other';
            return `<button onclick="switchTab('other')" class="nbm-tab ${otherTabActive ? 'nbm-on' : ''}">Other</button>`;
        })()}
                </div>
            </div>

            <!-- Scrollable Content Area -->
            <div class="flex-1 min-h-0 w-full relative bg-[#F5F5F7] nbm-body">
                <div class="nbm-hero">
                    <div><h2>${title}</h2><p>Access ${title.toLowerCase()} and study materials for your courses.</p></div>
                    <svg class="nbm-illus" viewBox="0 0 120 84" aria-hidden="true"><g fill="none" stroke="#111110" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 26c14-8 28-8 40 0v44c-12-8-26-8-40 0z" fill="#fff"/><path d="M98 26c-14-8-28-8-40 0v44c12-8 26-8 40 0z" fill="#fff"/><path d="M26 34c8-3 16-3 24 0M26 44c8-3 16-3 24 0M26 54c8-3 16-3 24 0"/></g><g transform="rotate(-6 78 30)"><rect x="60" y="14" width="36" height="30" rx="3" fill="#f6d88a" stroke="#e2b64b"/></g><path d="M96 58l16 14" stroke="#111110" stroke-width="3" stroke-linecap="round"/><g stroke="#2f6bd8" stroke-width="2" stroke-linecap="round"><path d="M56 6l3 6M64 4l1 7M48 8l5 5"/></g><g stroke="#e2b64b" stroke-width="2" stroke-linecap="round"><path d="M104 8l-3 6M110 14l-6 3"/></g></svg>
                </div>
                ${contentHtml}
            </div>
        </div>`;

    // Attach smart search event listener without re-rendering
    setTimeout(() => {
        const smartSearchInput = document.getElementById('smartSearchInput');
        const searchIconBtn = document.getElementById('searchIconBtn');
        const rightSearchBtn = document.getElementById('rightSearchBtn');

        if (smartSearchInput) {
            // Remove any existing listeners to prevent duplicates
            const newInput = smartSearchInput.cloneNode(true);
            smartSearchInput.parentNode.replaceChild(newInput, smartSearchInput);

            let isUserTyping = false;
            let pendingSearchText = '';

            // Function to run search and close keyboard smoothly
            const runSearch = (closeKeyboard = false) => {
                const searchText = newInput.value.trim();
                if (searchText === '') return;

                // Close keyboard if requested (when clicking search button)
                if (closeKeyboard) {
                    newInput.blur();
                    isUserTyping = false;
                }

                unifiedModalState.filterText = searchText;

                requestAnimationFrame(() => {
                    renderUnifiedModal();

                    // Never restore focus after search - let user tap to open keyboard
                });
            };

            // Force focus handler - prevent scroll jump
            newInput.addEventListener('focus', () => {
                isUserTyping = true;
                // Prevent scroll jump when keyboard opens
                window.scrollTo({ top: 0, behavior: 'instant' });
                // Force keep keyboard open
                newInput.setAttribute('inputmode', 'text');
            });

            // Prevent blur unless back button is pressed or search button clicked
            newInput.addEventListener('blur', (e) => {
                // Only blur if user explicitly tapped outside or back button
                if (!e.relatedTarget && isUserTyping && !window.allowSearchBlur) {
                    e.preventDefault();
                    setTimeout(() => {
                        const input = document.getElementById('smartSearchInput');
                        if (input && isUserTyping) {
                            input.focus();
                        }
                    }, 0);
                } else {
                    // User tapped back button or outside - allow blur
                    isUserTyping = false;
                    window.allowSearchBlur = false;
                }
            });

            // Input listener - NO auto-search, just store value
            newInput.addEventListener('input', (e) => {
                e.stopPropagation();
                isUserTyping = true;
                pendingSearchText = e.target.value;
                // Don't trigger search on every keystroke
            });

            // Enter key handler - trigger search and close keyboard
            newInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    window.allowSearchBlur = true;
                    runSearch(true);
                }
            });

            // Left search icon click handler (gray icon) - close keyboard
            if (searchIconBtn) {
                searchIconBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.allowSearchBlur = true;
                    runSearch(true);
                });
            }

            // Right search button click handler (blue button) - close keyboard
            if (rightSearchBtn) {
                // Remove inline onclick to prevent conflicts
                rightSearchBtn.removeAttribute('onclick');
                rightSearchBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    window.allowSearchBlur = true;
                    runSearch(true);
                });
            }

            // Don't auto-focus - let user tap to open keyboard manually
        }
    }, 10);

}

window.switchTab = async function (tab) {
    await ensureHeavyStudyDataLoaded(tab);
    unifiedModalState.activeTab = tab;
    unifiedModalState.selectedDegree = null;
    unifiedModalState.selectedSubject = null;
    unifiedModalState.filterText = '';
    renderUnifiedModal();
};

window.selectDegree = function (degree) {
    unifiedModalState.selectedDegree = degree;
    unifiedModalState.filterText = '';
    renderUnifiedModal();
};

window.selectSubject = function (subject) {
    unifiedModalState.selectedSubject = subject;
    unifiedModalState.filterText = '';
    renderUnifiedModal();
};

window.goBack = function () {
    // Allow blur for back button
    window.allowSearchBlur = true;

    // Force blur the search input to close keyboard
    const searchInput = document.getElementById('smartSearchInput');
    if (searchInput) {
        searchInput.blur();
    }

    if (unifiedModalState.selectedSubject) {
        unifiedModalState.selectedSubject = null;
    } else if (unifiedModalState.selectedDegree) {
        unifiedModalState.selectedDegree = null;
    }
    unifiedModalState.filterText = '';
    renderUnifiedModal();
};

window.closeUnifiedModal = function (fromHistory = false) {
    // Allow blur for close button
    window.allowSearchBlur = true;

    // Force blur the search input to close keyboard before closing modal
    const searchInput = document.getElementById('smartSearchInput');
    if (searchInput) {
        searchInput.blur();
    }

    const modal = document.getElementById('unifiedStudyModal');
    if (modal) modal.remove();

    // Apple-style restore without jump
    closeModalWithRestore();

    // Go back in history ONLY if not already handling popstate
    if (!fromHistory) {
        history.back();
    }
};

// PYQ Modal Functions with Navigation Stack
let pyqModalStack = [];

window.openPyqDegreeModal = function (degree, fromHistory = false) {
    const degreeData = pyqData[degree];
    let content = `
        <div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-3">`;

    for (const subject in degreeData) {
        const subjectData = degreeData[subject];
        if (typeof subjectData === 'object' && !subjectData.url) {
            content += `
                <button onclick="openPyqSubjectModal('${degree}', '${subject.replace(/'/g, "\\'")}')" class="w-full flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 rounded-lg transition-all shadow-sm hover:shadow-md text-left border border-purple-200">
                    <h4 class="text-md font-bold text-gray-800">${subject}</h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </button>`;
        } else {
            content += `
                <a href="${subjectData}" target="_self" class="pdf-link flex items-center gap-2 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200" data-pdf-url="${subjectData}" data-pdf-title="${subject}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    <span class="font-semibold text-sm">${subject}</span>
                </a>`;
        }
    }
    content += `</div>`;

    // Create or update modal
    let modal = document.getElementById('pyqNavigationModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pyqNavigationModal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4';
        modal.onclick = function (e) { if (e.target === modal) closePyqNavigationModal(); };
        document.body.appendChild(modal);
    }

    pyqModalStack = [{ degree, content, title: `${degree} - PYQ`, scrollY: window.scrollY }];

    // Push to history ONLY if not from popstate
    if (!fromHistory) {
        history.pushState(
            {
                type: 'pyqNavigation',
                stack: [...pyqModalStack]
            },
            '',
            window.location.pathname + window.location.search
        );
    }

    updatePyqModal();
};

window.openPyqSubjectModal = function (degree, subject) {
    const subjectData = pyqData[degree][subject];
    let content = `<div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-4">`;

    for (const semester in subjectData) {
        const files = subjectData[semester];
        if (Array.isArray(files) && files.length > 0) {
            content += `
                <div class="border rounded-lg p-4 bg-gradient-to-r from-gray-50 to-gray-100">
                    <h5 class="text-lg font-bold text-gray-800 mb-3 uppercase flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                        ${semester}
                    </h5>
                    <div class="grid grid-cols-1 gap-2">`;

            files.forEach(file => {
                content += `
                    <a href="${file.url}" target="_self" class="pdf-link flex items-center gap-3 p-3 bg-white rounded-lg hover:bg-gray-100 transition-colors border border-gray-200 hover:border-gray-500 group" data-pdf-url="${file.url}" data-pdf-title="${file.name}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-black flex-shrink-0 group-hover:scale-110 transition-transform"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                        <span class="font-semibold text-sm flex-1">${file.name}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 group-hover:text-black"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                    </a>`;
            });

            content += `</div></div>`;
        }
    }
    content += `</div>`;

    pyqModalStack.push({ degree, subject, content, title: `${subject} - PYQ` });

    // Update history with new stack
    history.replaceState(
        {
            type: 'pyqNavigation',
            stack: [...pyqModalStack]
        },
        '',
        window.location.pathname + window.location.search
    );

    updatePyqModal();
};

function updatePyqModal() {
    const modal = document.getElementById('pyqNavigationModal');
    if (!modal) return;

    const current = pyqModalStack[pyqModalStack.length - 1];
    const hasBack = pyqModalStack.length > 1;

    // keep modal size constant; place dynamic content inside .pyq-modal-content
    modal.innerHTML = `
        <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden shadow-2xl" onclick="event.stopPropagation()">
            <div class="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-500 to-blue-600">
                <div class="flex items-center gap-3">
                    ${hasBack ? `
                        <button id="pyq-back-btn" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                        </button>
                    ` : ''}
                    <h2 class="text-2xl font-bold text-white">${current.title}</h2>
                </div>
                <button id="pyq-close-btn" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            <div class="pyq-modal-content-wrapper p-4">
                <div class="pyq-modal-content opacity-0 transition-opacity duration-200">${current.content}</div>
            </div>
        </div>`;

    // Attach handlers after content is in DOM
    const backBtn = modal.querySelector('#pyq-back-btn');
    if (backBtn) backBtn.addEventListener('click', function (e) { e.stopPropagation(); goBackPyq(); });

    const closeBtn = modal.querySelector('#pyq-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', function (e) { e.stopPropagation(); modal.remove(); });

    // fade in the inner content for smooth transition
    const inner = modal.querySelector('.pyq-modal-content');
    if (inner) {
        // force a reflow then remove opacity-0 to trigger transition
        requestAnimationFrame(() => {
            inner.classList.remove('opacity-0');
        });
    }
}

window.goBackPyq = function () {
    if (pyqModalStack.length > 1) {
        pyqModalStack.pop();

        // Update history with new stack
        history.replaceState(
            {
                type: 'pyqNavigation',
                stack: [...pyqModalStack]
            },
            '',
            window.location.pathname + window.location.search
        );

        updatePyqModal();
    } else {
        // Last item in stack, close the modal
        closePyqNavigationModal();
    }
};

window.closePyqNavigationModal = function (fromHistory = false) {
    const modal = document.getElementById('pyqNavigationModal');
    if (modal) modal.remove();
    pyqModalStack = [];

    // Go back in history ONLY if not already handling popstate
    if (!fromHistory) {
        history.back();
    }
};

// History API: Handle back button navigation
window.addEventListener('popstate', function (event) {
    console.log('🔙 Back button pressed, state:', event.state);

    // Handle PDF viewer close
    if (event.state && event.state.type === 'pdfViewer') {
        // Restore PDF viewer state
        if (window.openPDFViewer) {
            openPDFViewer(event.state.url, event.state.title);
        }
    } else if (document.getElementById('pdfViewerModal') && !document.getElementById('pdfViewerModal').classList.contains('hidden')) {
        // PDF viewer is open but no state - close it
        if (window.closePDFViewer) {
            closePDFViewer(true);
        }
    } else if (event.state && event.state.type === 'unifiedModal') {
        // Restore unified modal (PYQ/Notes/etc selection screen)
        openUnifiedModal(event.state.tab, true);

        // Restore scroll position if saved
        if (event.state.scrollY !== undefined) {
            requestAnimationFrame(() => {
                window.scrollTo({
                    top: event.state.scrollY,
                    left: 0,
                    behavior: 'instant'
                });
            });
        }
    } else if (event.state && event.state.type === 'pyqNavigation') {
        // Restore PYQ navigation modal with stack
        if (event.state.stack && event.state.stack.length > 0) {
            pyqModalStack = [...event.state.stack];

            // Recreate modal if it doesn't exist
            let modal = document.getElementById('pyqNavigationModal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'pyqNavigationModal';
                modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4';
                modal.onclick = function (e) { if (e.target === modal) closePyqNavigationModal(); };
                document.body.appendChild(modal);
            }

            updatePyqModal();
        }
    } else {
        // No state or unrecognized state - close all modals
        const unifiedModal = document.getElementById('unifiedStudyModal');
        if (unifiedModal) {
            closeUnifiedModal(true);
        }

        const pyqNavModal = document.getElementById('pyqNavigationModal');
        if (pyqNavModal) {
            closePyqNavigationModal(true);
        }
    }
});

function renderPracticalsModal() {
    const practicalsContent = document.getElementById('practicalsContent');
    if (!practicalsContent) return;
    let content = '<div class="p-6"><button onclick="openUnifiedModal(\'practicals\')" class="w-full py-4 px-6 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg><span>Browse Practicals</span></button></div>';
    practicalsContent.innerHTML = content;
}

function renderAssignmentsModal() {
    const assignmentsContent = document.getElementById('assignmentsContent');
    if (!assignmentsContent) return;
    let content = '<div class="p-6"><button onclick="openUnifiedModal(\'assignments\')" class="w-full py-4 px-6 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg><span>Browse Assignments</span></button></div>';
    assignmentsContent.innerHTML = content;
}

function renderNotesModal() {
    const notesContent = document.getElementById('notesContent');
    if (!notesContent) return;
    let content = '<div class="p-6"><button onclick="openUnifiedModal(\'notes\')" class="w-full py-4 px-6 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg><span>Browse Notes</span></button></div>';
    notesContent.innerHTML = content;
}

// Notes Modal Functions with Navigation Stack
let notesModalStack = [];

window.openNotesDegreeModal = function (degree) {
    const degreeData = notesData[degree];
    let content = `
        <div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-3">`;

    for (const subject in degreeData) {
        const subjectData = degreeData[subject];
        if (typeof subjectData === 'object' && !subjectData.url) {
            content += `
                <button onclick="openNotesSubjectModal('${degree}', '${subject.replace(/'/g, "\\'")}')" class="w-full flex items-center justify-between p-4 bg-gradient-to-r from-teal-50 to-teal-100 hover:from-teal-100 hover:to-teal-200 rounded-lg transition-all shadow-sm hover:shadow-md text-left border border-teal-200">
                    <h4 class="text-md font-bold text-gray-800">${subject}</h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </button>`;
        } else {
            content += `
                <a href="${subjectData}" target="_blank" class="flex items-center gap-2 p-4 bg-gray-50 rounded-lg hover:bg-green-100 transition-colors border border-gray-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    <span class="font-semibold text-sm">${subject}</span>
                </a>`;
        }
    }
    content += `</div>`;

    // Create or update modal
    let modal = document.getElementById('notesNavigationModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'notesNavigationModal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4';
        modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
        document.body.appendChild(modal);
    }

    notesModalStack = [{ degree, content, title: `${degree} - Notes` }];
    updateNotesModal();
};

window.openNotesSubjectModal = function (degree, subject) {
    const subjectData = notesData[degree][subject];
    let content = `<div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-4">`;

    for (const semester in subjectData) {
        const files = subjectData[semester];
        if (Array.isArray(files) && files.length > 0) {
            content += `
                <div class="border rounded-lg p-4 bg-gradient-to-r from-gray-50 to-gray-100">
                    <h5 class="text-lg font-bold text-gray-800 mb-3 uppercase flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                        ${semester}
                    </h5>
                    <div class="grid grid-cols-1 gap-2">`;

            files.forEach(file => {
                content += `
                    <a href="${file.url}" target="_self" class="pdf-link flex items-center gap-3 p-3 bg-white rounded-lg hover:bg-green-50 transition-colors border border-gray-200 hover:border-green-300 group">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-green-600 flex-shrink-0 group-hover:scale-110 transition-transform"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                        <span class="font-semibold text-sm flex-1">${file.name}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 group-hover:text-green-600"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                    </a>`;
            });

            content += `</div></div>`;
        }
    }
    content += `</div>`;

    notesModalStack.push({ degree, subject, content, title: `${subject} - Notes` });
    updateNotesModal();
};

function updateNotesModal() {
    const modal = document.getElementById('notesNavigationModal');
    if (!modal) return;

    const current = notesModalStack[notesModalStack.length - 1];
    const hasBack = notesModalStack.length > 1;

    modal.innerHTML = `
        <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden shadow-2xl" onclick="event.stopPropagation()">
            <div class="flex items-center justify-between p-6 border-b bg-gradient-to-r from-green-500 to-green-600">
                <div class="flex items-center gap-3">
                    ${hasBack ? `
                        <button onclick="goBackNotes()" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                        </button>
                    ` : ''}
                    <h2 class="text-2xl font-bold text-white">${current.title}</h2>
                </div>
                <button onclick="document.getElementById('notesNavigationModal').remove()" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            ${current.content}
        </div>`;
}

window.goBackNotes = function () {
    if (notesModalStack.length > 1) {
        notesModalStack.pop();
        updateNotesModal();
    }
};

// Assignments Modal Functions with Navigation Stack
let assignmentsModalStack = [];

window.openAssignmentsDegreeModal = function (degree) {
    const degreeData = assignmentsData[degree];
    let content = `
        <div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-3">`;

    for (const subject in degreeData) {
        const subjectData = degreeData[subject];
        if (typeof subjectData === 'object' && !subjectData.url) {
            content += `
                <button onclick="openAssignmentsSubjectModal('${degree}', '${subject.replace(/'/g, "\\'")}')" class="w-full flex items-center justify-between p-4 bg-gradient-to-r from-pink-50 to-pink-100 hover:from-pink-100 hover:to-pink-200 rounded-lg transition-all shadow-sm hover:shadow-md text-left border border-pink-200">
                    <h4 class="text-md font-bold text-gray-800">${subject}</h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </button>`;
        } else {
            content += `
                <a href="${subjectData}" target="_blank" class="flex items-center gap-2 p-4 bg-gray-50 rounded-lg hover:bg-purple-100 transition-colors border border-gray-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    <span class="font-semibold text-sm">${subject}</span>
                </a>`;
        }
    }
    content += `</div>`;

    // Create or update modal
    let modal = document.getElementById('assignmentsNavigationModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'assignmentsNavigationModal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4';
        modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
        document.body.appendChild(modal);
    }

    assignmentsModalStack = [{ degree, content, title: `${degree} - Assignments` }];
    updateAssignmentsModal();
};

window.openAssignmentsSubjectModal = function (degree, subject) {
    const subjectData = assignmentsData[degree][subject];
    let content = `<div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-4">`;

    for (const semester in subjectData) {
        const files = subjectData[semester];
        if (Array.isArray(files) && files.length > 0) {
            content += `
                <div class="border rounded-lg p-4 bg-gradient-to-r from-gray-50 to-gray-100">
                    <h5 class="text-lg font-bold text-gray-800 mb-3 uppercase flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                        ${semester}
                    </h5>
                    <div class="grid grid-cols-1 gap-2">`;

            files.forEach(file => {
                content += `
                    <a href="${file.url}" target="_self" class="pdf-link flex items-center gap-3 p-3 bg-white rounded-lg hover:bg-purple-50 transition-colors border border-gray-200 hover:border-purple-300 group">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-purple-600 flex-shrink-0 group-hover:scale-110 transition-transform"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                        <span class="font-semibold text-sm flex-1">${file.name}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 group-hover:text-purple-600"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                    </a>`;
            });

            content += `</div></div>`;
        }
    }
    content += `</div>`;

    assignmentsModalStack.push({ degree, subject, content, title: `${subject} - Assignments` });
    updateAssignmentsModal();
};

function updateAssignmentsModal() {
    const modal = document.getElementById('assignmentsNavigationModal');
    if (!modal) return;

    const current = assignmentsModalStack[assignmentsModalStack.length - 1];
    const hasBack = assignmentsModalStack.length > 1;

    modal.innerHTML = `
        <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden shadow-2xl" onclick="event.stopPropagation()">
            <div class="flex items-center justify-between p-6 border-b bg-gradient-to-r from-purple-500 to-purple-600">
                <div class="flex items-center gap-3">
                    ${hasBack ? `
                        <button onclick="goBackAssignments()" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                        </button>
                    ` : ''}
                    <h2 class="text-2xl font-bold text-white">${current.title}</h2>
                </div>
                <button onclick="document.getElementById('assignmentsNavigationModal').remove()" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            ${current.content}
        </div>`;
}

window.goBackAssignments = function () {
    if (assignmentsModalStack.length > 1) {
        assignmentsModalStack.pop();
        updateAssignmentsModal();
    }
};

// Practicals Modal Functions with Navigation Stack
let practicalsModalStack = [];

window.openPracticalsDegreeModal = function (degree) {
    const degreeData = practicalsData[degree];
    let content = `
        <div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-3">`;

    for (const subject in degreeData) {
        const subjectData = degreeData[subject];
        if (typeof subjectData === 'object' && !subjectData.url) {
            content += `
                <button onclick="openPracticalsSubjectModal('${degree}', '${subject.replace(/'/g, "\\'")}')" class="w-full flex items-center justify-between p-4 bg-gradient-to-r from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 rounded-lg transition-all shadow-sm hover:shadow-md text-left border border-amber-200">
                    <h4 class="text-md font-bold text-gray-800">${subject}</h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </button>`;
        } else {
            content += `
                <a href="${subjectData}" target="_blank" class="flex items-center gap-2 p-4 bg-gray-50 rounded-lg hover:bg-orange-100 transition-colors border border-gray-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    <span class="font-semibold text-sm">${subject}</span>
                </a>`;
        }
    }
    content += `</div>`;

    // Create or update modal
    let modal = document.getElementById('practicalsNavigationModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'practicalsNavigationModal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4';
        modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
        document.body.appendChild(modal);
    }

    practicalsModalStack = [{ degree, content, title: `${degree} - Practicals` }];
    updatePracticalsModal();
};

window.openPracticalsSubjectModal = function (degree, subject) {
    const subjectData = practicalsData[degree][subject];
    let content = `<div class="p-6 overflow-y-auto max-h-[calc(80vh-88px)] space-y-4">`;

    for (const semester in subjectData) {
        const files = subjectData[semester];
        if (Array.isArray(files) && files.length > 0) {
            content += `
                <div class="border rounded-lg p-4 bg-gradient-to-r from-gray-50 to-gray-100">
                    <h5 class="text-lg font-bold text-gray-800 mb-3 uppercase flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                        ${semester}
                    </h5>
                    <div class="grid grid-cols-1 gap-2">`;

            files.forEach(file => {
                content += `
                    <a href="${file.url}" target="_self" class="pdf-link flex items-center gap-3 p-3 bg-white rounded-lg hover:bg-orange-50 transition-colors border border-gray-200 hover:border-orange-300 group">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-orange-600 flex-shrink-0 group-hover:scale-110 transition-transform"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                        <span class="font-semibold text-sm flex-1">${file.name}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400 group-hover:text-orange-600"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                    </a>`;
            });

            content += `</div></div>`;
        }
    }
    content += `</div>`;

    practicalsModalStack.push({ degree, subject, content, title: `${subject} - Practicals` });
    updatePracticalsModal();
};

function updatePracticalsModal() {
    const modal = document.getElementById('practicalsNavigationModal');
    if (!modal) return;

    const current = practicalsModalStack[practicalsModalStack.length - 1];
    const hasBack = practicalsModalStack.length > 1;

    modal.innerHTML = `
        <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden shadow-2xl" onclick="event.stopPropagation()">
            <div class="flex items-center justify-between p-6 border-b bg-gradient-to-r from-orange-500 to-orange-600">
                <div class="flex items-center gap-3">
                    ${hasBack ? `
                        <button onclick="goBackPracticals()" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                        </button>
                    ` : ''}
                    <h2 class="text-2xl font-bold text-white">${current.title}</h2>
                </div>
                <button onclick="document.getElementById('practicalsNavigationModal').remove()" class="text-white hover:bg-white/20 rounded-full p-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            ${current.content}
        </div>`;
}

window.goBackPracticals = function () {
    if (practicalsModalStack.length > 1) {
        practicalsModalStack.pop();
        updatePracticalsModal();
    }
};

// Toggle function for collapsible degrees (kept for backward compatibility)
function toggleDegree(id) {
    const content = document.getElementById(id);
    const icon = document.getElementById(id + '-icon');

    if (content.classList.contains('hidden')) {
        content.classList.remove('hidden');
        icon.style.transform = 'rotate(180deg)';
    } else {
        content.classList.add('hidden');
        icon.style.transform = 'rotate(0deg)';
    }
}

window.toggleDegree = toggleDegree;

function renderSellForm(item = 'Book', args = {}) {
    const isBookFlow = item === 'Book';
    const contentTarget = sellBookModalContent;

    if (isBookFlow && (!args.stage || args.stage === 'primary')) {
        sellFlowState = { stage: 'primary', primary: null, secondary: null };
    }

    if (!isBookFlow) {
        ModalManager.close('sellBookModal');
        setTimeout(() => {
            window.location.href = 'my-library.html?action=sell';
        }, 300);
        return;
    }

    const getSubtitle = () => {
        if (sellFlowState.stage === 'primary') return 'First, select your main stream';
        if (sellFlowState.stage === 'secondary') return `Next, select your subject in ${sellFlowState.primary}`;
        if (sellFlowState.stage === 'form') return 'Fill in the book details';
    };

    const headerHTML = `
        <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 md:backdrop-blur-md z-10">
            <div class="flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-orange-500"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                <div><h2 class="text-2xl font-bold">Sell Your Book</h2><p class="text-gray-600">${getSubtitle()}</p></div>
            </div>
            <button id="closeSellModalBtn" class="bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-all button-animation" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </div>`;

    let bodyHTML = '';

    if (sellFlowState.stage === 'primary') {
        const streams = Object.keys(sellStreamsData);
        bodyHTML = `<div class="space-y-3">${streams.map(stream => `<button class="stream-btn w-full p-4 text-left border rounded-lg hover:bg-gray-100 transition-colors button-animation" data-stream="${stream}">${stream}</button>`).join('')}</div>`;
    }

    if (sellFlowState.stage === 'secondary') {
        const subStreams = sellStreamsData[sellFlowState.primary];
        bodyHTML = `
            <button class="back-btn font-semibold text-black mb-4 hover:underline button-animation" data-target="primary">← Back to main streams</button>
            <div class="space-y-3">${subStreams.map(stream => `<button class="stream-btn w-full p-4 text-left border rounded-lg hover:bg-gray-100 transition-colors button-animation" data-stream="${stream}">${stream}</button>`).join('')}</div>`;
    }

    if (sellFlowState.stage === 'form') {
        bodyHTML = `
            <button class="back-btn font-semibold text-black mb-4 hover:underline button-animation" data-target="secondary">← Back to subjects</button>
            <form id="sellBookForm" class="space-y-6">
                <div class="bg-gray-100 border border-blue-200 rounded-lg p-4 mb-6">
                    <p class="font-semibold text-blue-900">Stream: ${sellFlowState.primary}</p>
                    <p class="text-gray-800">Subject: ${sellFlowState.secondary}</p>
                </div>
                
                <div>
                    <label class="block font-semibold text-gray-700 mb-2">Book Title *</label>
                    <input type="text" name="bookTitle" required placeholder="e.g., Mathematics Textbook Part 1" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black">
                </div>
                
                <div>
                    <label class="block font-semibold text-gray-700 mb-2">Author Name</label>
                    <input type="text" name="authorName" placeholder="e.g., R.D. Sharma (Optional)" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black">
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block font-semibold text-gray-700 mb-2">Condition *</label>
                        <select name="condition" required class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black">
                            <option value="">Select</option>
                            <option value="Like New">Like New</option>
                            <option value="Good">Good</option>
                            <option value="Fair">Fair</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold text-gray-700 mb-2">Price (₹) *</label>
                        <input type="number" name="price" required placeholder="e.g., 250" min="0" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black">
                    </div>
                </div>
                
                <div>
                    <label class="block font-semibold text-gray-700 mb-2">Your WhatsApp Number *</label>
                    <input type="tel" name="whatsapp" required placeholder="e.g., 9876543210" pattern="[0-9]{10}" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black">
                </div>
                
                <div>
                    <label class="block font-semibold text-gray-700 mb-2">Additional Details</label>
                    <textarea name="details" rows="3" placeholder="Any additional information about the book..." class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"></textarea>
                </div>
                
                <div>
                    <label class="block font-semibold text-gray-700 mb-2">Book Photo <span class="text-gray-400 font-normal text-sm">(Optional — recommended)</span></label>
                    <div id="sellBookImgUploadWrapper" data-imgbb-zone="1"
                         style="border:2px dashed #d1d5db;border-radius:12px;padding:24px;text-align:center;cursor:pointer;transition:border-color 0.2s;background:#fafafa;"
                         onclick="document.getElementById('sellBookImgInput').click()"
                         onmouseenter="this.style.borderColor='#3b82f6'" onmouseleave="this.style.borderColor='#d1d5db'">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="1.5" style="margin:0 auto 8px;display:block;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        <p style="color:#6b7280;font-size:13px;font-weight:600;">Tap to add a book photo</p>
                        <p style="color:#9ca3af;font-size:11px;margin-top:3px;">JPG · PNG · WEBP · Max 10 MB</p>
                    </div>
                    <input type="file" id="sellBookImgInput" accept="image/*" style="display:none;"
                           data-imgbb-upload data-imgbb-wrapper="sellBookImgUploadWrapper" data-imgbb-hidden="sellBookImgUrl">
                    <input type="hidden" id="sellBookImgUrl" name="imageUrl">
                </div>
                
                <button type="submit" class="w-full bg-black text-white font-bold py-4 px-6 rounded-lg hover:bg-gray-800 transition-colors button-animation">
                    List Your Book for Sale
                </button>
            </form>`;
    }

    contentTarget.innerHTML = headerHTML + `<div class="flex-grow p-8 overflow-y-auto">${bodyHTML}</div>`;

    const setupStreamButtons = () => {
        contentTarget.querySelectorAll('.stream-btn').forEach(btn => {
            btn.onclick = preventDoubleClick(() => {
                const stream = btn.dataset.stream;
                if (sellFlowState.stage === 'primary') {
                    sellFlowState.primary = stream;
                    if (sellStreamsData[stream] && sellStreamsData[stream].length > 0) {
                        sellFlowState.stage = 'secondary';
                    } else {
                        sellFlowState.stage = 'form';
                    }
                } else {
                    sellFlowState.secondary = stream;
                    sellFlowState.stage = 'form';
                }
                renderSellForm('Book', sellFlowState);
            });
        });
    };

    if (sellFlowState.stage === 'primary' || sellFlowState.stage === 'secondary') {
        setupStreamButtons();
    }

    contentTarget.querySelectorAll('.back-btn').forEach(btn => {
        btn.onclick = preventDoubleClick(() => {
            const targetStage = btn.dataset.target;
            sellFlowState.stage = targetStage;
            if (targetStage === 'primary') { sellFlowState.primary = null; sellFlowState.secondary = null; }
            if (targetStage === 'secondary') { sellFlowState.secondary = null; }
            renderSellForm('Book', sellFlowState);
        });
    });

    // Handle form submission
    const form = contentTarget.querySelector('#sellBookForm');
    if (form) {
        // Wire up imgbb image upload for book photo
        const imgInput = form.querySelector('#sellBookImgInput');
        const imgWrapper = form.querySelector('#sellBookImgUploadWrapper');
        const hiddenImg = form.querySelector('#sellBookImgUrl');
        const submitBtn = form.querySelector('button[type="submit"]');
        if (imgInput && imgWrapper && typeof window.setupImgbbUpload === 'function') {
            window.setupImgbbUpload({ inputEl: imgInput, wrapperEl: imgWrapper, hiddenInputEl: hiddenImg, submitBtn });
        }
        form.onsubmit = async (e) => {
            e.preventDefault();
            const submitBtn = form.querySelector('button[type="submit"]');

            // Auth guard — listings rule requires request.auth != null + ownerUid
            if (!window.currentUser) {
                if (typeof showToast === 'function') showToast('Please log in to list your book.', true);
                else alert('Please log in to list your book.');
                return;
            }

            const formData = new FormData(form);
            const listingDoc = {
                transactionType: 'paid sell book',
                stream: sellFlowState.primary,
                subject: sellFlowState.secondary,
                bookTitle: formData.get('bookTitle'),
                author: formData.get('authorName'),
                condition: formData.get('condition'),
                price: parseFloat(formData.get('price')) || 0,
                sellerPhone: formData.get('whatsapp'),
                details: formData.get('details'),
                imageUrl: formData.get('imageUrl') || null,
                status: 'Available',
                ownerUid: window.currentUser.uid,
                userEmail: window.currentUser.email,
                userName: window.currentUser.displayName || window.currentUser.email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            // Save to Firebase
            try {
                if (submitBtn) {
                    submitBtn.innerHTML = '<svg class="animate-spin inline-block w-5 h-5" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Saving...';
                    submitBtn.disabled = true;
                }

                // Save to 'listings' (has Firestore rule with ownerUid guard)
                await db.collection('listings').add(listingDoc);

                ModalManager.close('sellBookModal');
                if (typeof showSuccessModal === 'function') {
                    showSuccessModal(
                        'Listed Successfully!',
                        listingDoc.bookTitle,
                        'Your book has been listed for sale. Interested buyers will contact you on WhatsApp soon!'
                    );
                } else {
                    alert('Your book has been listed successfully!');
                }
            } catch (error) {
                console.error('Error saving to Firebase:', error);
                if (typeof showToast === 'function') showToast('Error listing book. Please try again.', true);
                else alert('Error listing book. Please try again.');
                if (submitBtn) {
                    submitBtn.innerHTML = 'List Your Book for Sale';
                    submitBtn.disabled = false;
                }
            }
        };
    }
}

// --- STUDY MATERIAL FLOW ---
function renderStudyMaterialFlow(type) {
    // Reset state
    if (!studyMaterialFlowState.stage || studyMaterialFlowState.stage === 'start') {
        studyMaterialFlowState = { stage: 'stream', type: type, stream: null, subStream: null, year: null, semester: null, subject: null };
    }

    const content = itemSelectionContent;
    let bodyHTML = '';

    const renderHeader = (subtitle) => {
        return `<div class="sticky top-0 bg-white/80 backdrop-blur-sm z-10 p-8 pb-4 mb-4"><h2 class="text-4xl font-bold text-center">Find ${studyMaterialFlowState.type}</h2><p class="text-center text-gray-600">${subtitle}</p></div>`;
    };

    const mainContent = document.createElement('div');
    mainContent.className = 'px-8 pb-8';

    switch (studyMaterialFlowState.stage) {
        case 'stream':
            const streams = Object.keys(sellStreamsData);
            bodyHTML += renderHeader('Select your main stream');
            mainContent.innerHTML = `<div class="space-y-3">${streams.map(stream => `<button class="flow-btn w-full p-4 text-left border rounded-lg hover:bg-gray-100 transition-colors button-animation" data-value="${stream}">${stream}</button>`).join('')}</div>`;
            break;

        case 'subStream':
            const subStreams = sellStreamsData[studyMaterialFlowState.stream];
            bodyHTML += renderHeader(`Select subject in ${studyMaterialFlowState.stream}`);
            mainContent.innerHTML = `<button class="flow-back-btn font-semibold text-black mb-4 hover:underline button-animation" data-target="stream">← Back to streams</button>`;
            mainContent.innerHTML += `<div class="space-y-3">${subStreams.map(sub => `<button class="flow-btn w-full p-4 text-left border rounded-lg hover:bg-gray-100 transition-colors button-animation" data-value="${sub}">${sub}</button>`).join('')}</div>`;
            break;

        case 'year':
            bodyHTML += renderHeader(`Select Year`);
            const backTarget = sellStreamsData[studyMaterialFlowState.stream]?.length > 0 ? 'subStream' : 'stream';
            let yearContent = `<button class="flow-back-btn font-semibold text-black mb-4 hover:underline button-animation" data-target="${backTarget}">← Back</button>`;
            const years = Array.from({ length: 11 }, (_, i) => 2025 - i); // 2025 to 2015
            if (type === 'PYQ') {
                yearContent += `<button class="flow-btn w-full p-4 text-left border rounded-lg hover:bg-gray-100 transition-colors bg-gray-100 border-blue-200 font-bold button-animation" data-value="PYQ Pack">PYQ Pack</button><hr class="my-4">`;
            }
            yearContent += `<div class="grid grid-cols-3 sm:grid-cols-4 gap-4">${years.map(y => `<button class="flow-btn w-full p-4 text-center border rounded-lg hover:bg-gray-100 transition-colors button-animation" data-value="${y}">${y}</button>`).join('')}</div>`;
            mainContent.innerHTML = yearContent;
            break;

        case 'result':
            bodyHTML += renderHeader(`Results for ${studyMaterialFlowState.year}`);
            mainContent.innerHTML = `<button class="flow-back-btn font-semibold text-black mb-4 hover:underline button-animation" data-target="year">← Back to Year</button>`;
            mainContent.innerHTML += `<div class="text-center p-8 bg-gray-100 rounded-lg">
                <p class="font-semibold">${studyMaterialFlowState.stream} / ${studyMaterialFlowState.subStream || ''} / ${studyMaterialFlowState.year}</p>
                <h3 class="text-2xl font-bold my-4">Here are your ${studyMaterialFlowState.type}s!</h3>
                <p class="text-gray-600">(This is a placeholder. In a real app, PDFs would be listed here.)</p>
                <a href="#" class="mt-6 inline-block bg-black text-white font-bold py-3 px-6 rounded-lg button-animation">Download Pack</a>
            </div>`;
            break;
    }

    content.innerHTML = bodyHTML;
    content.appendChild(mainContent);

    content.querySelectorAll('.flow-btn').forEach(btn => {
        btn.onclick = preventDoubleClick(function () {
            const value = btn.dataset.value;
            let shouldContinueFlow = true;

            switch (studyMaterialFlowState.stage) {
                case 'stream':
                    studyMaterialFlowState.stream = value;
                    studyMaterialFlowState.stage = (sellStreamsData[value]?.length > 0) ? 'subStream' : 'year';
                    break;
                case 'subStream':
                    studyMaterialFlowState.subStream = value;
                    studyMaterialFlowState.stage = 'year';
                    break;
                case 'year':
                    studyMaterialFlowState.year = value;

                    if (studyMaterialFlowState.type === 'PYQ') {
                        const pyqLinks = {
                            '2025': 'https://drive.google.com/file/d/1hIdnFZJT1649n02wTNNlIDoLGOob07cv/view?usp=sharing',
                            '2024': 'https://drive.google.com/file/d/1oKI09ucdoO6sMO2hQy6SPDjDumFCuDeR/view?usp=sharing',
                            '2023': 'https://drive.google.com/file/d/1zLgeB5epCJj5EJMFWEKfWyCQpJU4MZdL/view?usp=sharing'
                        };
                        if (pyqLinks[value]) {
                            window.open(pyqLinks[value], '_blank');
                            shouldContinueFlow = false;
                        } else {
                            studyMaterialFlowState.stage = 'result'; // Go to placeholder if no link
                        }
                    }

                    else if (studyMaterialFlowState.type === 'Assignments') {
                        let link = studyMaterialFlowState.subStream === 'Physics'
                            ? 'https://drive.google.com/file/d/1OIagJmezoDjftt67HYVnNi6AY46LK3zb/view?usp=sharing'
                            : 'https://drive.google.com/file/d/1tZ-gX-Uc2PSImuyY4M_cJj9Meb32v3tN/view?usp=sharing';
                        window.open(link, '_blank');
                        shouldContinueFlow = false;
                    }

                    else if (studyMaterialFlowState.type === 'Practicals') {
                        const practicalLinks = [
                            'https://drive.google.com/file/d/11nIrNczcpaRMAy40VKv0QYMmJwomzF-e/view?usp=sharing', 'https://drive.google.com/file/d/1C3wrmx_EWjb6qodm4192FC7ki-XxMu1C/view?usp=sharing',
                            'https://drive.google.com/file/d/1NPFiC4yw0NRw46guR1Ycxmxcz2xreRWn/view?usp=sharing', 'https://drive.google.com/file/d/1PSN3n9SPp86I34qZJIBI4QTi8_Nv9uHF/view?usp=sharing',
                            'https://drive.google.com/file/d/1QUC_pOMbqENClvKYFyQ_hKa8RvWko4w_/view?usp=sharing', 'https://drive.google.com/file/d/1XI-bMQ7wNo2_t4ipOVdCgAVKT4DfYWCX/view?usp=sharing',
                            'https://drive.google.com/file/d/1j7UWWO1hW9fzDCPzgdN_IbEzppr2MSEA/view?usp=sharing', 'https://drive.google.com/file/d/1qL_0g6xFcL1tAygFOn3a6Y_vbwtSMyjS/view?usp=sharing',
                            'https://drive.google.com/file/d/1uGbG8jNLO2o9ziSAbjR-pyBogevMDRjB/view?usp=sharing', 'https://drive.google.com/file/d/1zFs2Zq8DmeMfJDqJf39RQvwJaRceXHrP/view?usp=sharing'
                        ];
                        showToast(`Starting download of ${practicalLinks.length} practical files...`);
                        practicalLinks.forEach((link, index) => {
                            setTimeout(() => { triggerDownload(getDriveDownloadUrl(link)); }, index * 500);
                        });
                        shouldContinueFlow = false;
                    }

                    else {
                        studyMaterialFlowState.stage = 'result';
                    }
                    break;
            }

            if (shouldContinueFlow) {
                renderStudyMaterialFlow(studyMaterialFlowState.type);
            }
        });
    });

    content.querySelectorAll('.flow-back-btn').forEach(btn => {
        btn.onclick = preventDoubleClick(function () {
            studyMaterialFlowState.stage = btn.dataset.target;
            renderStudyMaterialFlow(type);
        });
    });
}

// --- ABOUT US SCROLL ANIMATION ---
function setupScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, {
        rootMargin: '0px 0px -50px 0px'
    });

    document.querySelectorAll('.scroll-reveal').forEach(el => {
        observer.observe(el);
    });
}


// --- AcademyX Search and Render ---
const academyXContainer = document.getElementById('academy-x-content');
const academySearchInput = document.getElementById('academySearchInput');
const academySearchResults = document.getElementById('academySearchResults');

function toggleAiCourseAccordion(card) {
    const wrapper = card.closest('#ai-courses-grid');
    if (!wrapper) return;

    const allCards = wrapper.querySelectorAll('.ai-course-card-apple');
    const targetPanel = card.querySelector('.details-panel');
    const isOpening = !card.classList.contains('expanded');

    allCards.forEach(c => {
        if (c !== card) {
            c.classList.remove('expanded');
            c.querySelector('.details-panel').style.maxHeight = null;
        }
    });

    if (isOpening) {
        card.classList.add('expanded');
        targetPanel.style.maxHeight = '500px'; // Fixed height to ensure full visibility
        targetPanel.style.overflow = 'visible'; // Ensure content is not cut off
    } else {
        card.classList.remove('expanded');
        targetPanel.style.maxHeight = '0';
        targetPanel.style.overflow = 'hidden';
    }
}

function renderAcademyXSection(config) {
    const { id, title, data, itemRenderer, extraButton, wrapperClass = '' } = config;

    const sectionWrapper = document.createElement('div');
    sectionWrapper.id = `${id}-section`;
    if (wrapperClass) sectionWrapper.className = wrapperClass;

    // Use the new grid-based expandable wrapper
    let contentHTML = `
        <h3 id="${id}-heading" class="text-3xl font-bold mb-8 text-center">${title}</h3>
        <div id="${id}-wrapper" class="expandable-grid-wrapper" data-expanded="false">
            <div id="${id}-grid" class="${config.gridClass || 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'}">
                ${data.map(itemRenderer).join('')}
            </div>
        </div>
        <div id="view-more-${id}" class="text-center mt-12 space-y-2">
            <button class="view-toggle-btn mb-1 block mx-auto" data-toggle="expand" data-controls="${id}-wrapper" data-view-more-text="View More" data-view-less-text="View Less">View More</button>
            ${extraButton ? `<a href="${extraButton.link}" target="_blank" id="${id}-extra-btn" class="view-toggle-btn bg-black text-white hover:bg-gray-800 inline-block hidden">${extraButton.text}</a>` : ''}
        </div>
    `;
    sectionWrapper.innerHTML = contentHTML;
    academyXContainer.appendChild(sectionWrapper);
}

function renderAcademyX() {
    academyXContainer.innerHTML = '';

    renderAcademyXSection({
        id: 'ai-courses',
        title: 'Featured AI & Machine Learning Courses',
        data: aiCoursesData,
        gridClass: 'grid grid-cols-1 md:grid-cols-2 gap-6',
        itemRenderer: (course, index) => {
            const topicsHTML = course.topics ? `
                <h4 class="font-semibold mt-4 mb-2 text-gray-700">Topics Covered:</h4>
                <ul class="list-disc list-inside space-y-1 text-gray-600 text-sm">
                    ${course.topics.map(topic => `<li>${topic}</li>`).join('')}
                </ul>
            ` : '';

            return `
            <div class="course-card nbx-card bg-white overflow-hidden cursor-pointer">
                <div class="nbx-card__media">
                    <img src="${course.imageUrl}" alt="${course.name}" loading="lazy" fetchpriority="low" onerror="this.style.display='none'">
                    <span class="nbx-card__prov">${course.provider}</span>
                </div>
                <div class="nbx-card__body">
                    <div class="tl"><h3>${course.name}</h3><img src="${course.logo}" alt="${course.provider} logo" loading="lazy" fetchpriority="low" onerror="this.style.display='none'"></div>
                    <span class="bar"></span>
                    <p class="dur"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Duration: ${course.short_duration}</p>
                </div>
                <div class="course-details px-5">
                    <p class="text-gray-600 text-sm">${course.description}</p>
                    ${topicsHTML}
                    <a href="${course.link}" target="_blank" aria-label="Start learning ${course.name}" class="nbx-card__go">Start Learning<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
                </div>
                <div class="nbx-card__more"><span>+</span>Explore</div>
            </div>
        `
        },
        extraButton: { link: 'https://www.classcentral.com/search?q=ai', text: 'Explore Free Courses' }
    });

    renderAcademyXSection({
        id: 'platforms',
        title: 'Explore by Platform', // This title is now inside the section
        data: platformCardData,
        gridClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8',
        itemRenderer: platform => `
            <a href="${platform.link}" target="_blank" class="card-apple-platform">
                <div class="card-visual ${platform.gradientClass}" style="background-image: url('${platform.bgImage}');">
                    ${platform.iconHtml}
                </div>
                <div class="card-content-platform">
                    <h2 class="text-2xl font-bold text-gray-900 mb-2">${platform.name}</h2>
                    <p class="text-gray-600 flex-grow mb-6">${platform.description}</p>
                    <span class="card-link-platform mt-auto">Start learning free &rarr;</span>
                </div>
            </a>`,
        extraButton: { link: 'https://www.classcentral.com/report/free-certificates/', text: 'View All Courses' }
    });

    (function renderTopUniversities() {
        const allUnis = academyXData.universities;
        const unis = allUnis.slice(0, 4);
        const moreUnis = allUnis.slice(4, 8);
        const dots = ['#6d85d8', '#f0b429', '#111110', '#f0b429', '#6d85d8', '#f0b429', '#111110', '#f0b429'];
        const bank = '<svg viewBox="0 0 24 24"><path d="M3 9l9-5 9 5M4 9v9M20 9v9M2 21h20M8 12v5M12 12v5M16 12v5"/></svg>';
        const card = (u, i) => `
            <a href="${u.link}" target="_blank" rel="noopener" class="nbu__card" style="--dot:${dots[i % dots.length]}">
                <img src="${u.imageUrl}" alt="${u.name}" loading="lazy" fetchpriority="low">
                <span class="tx"><b>${u.name}</b><small><i></i>${u.courses.toLocaleString('en-IN')} free courses</small></span>
                <span class="bk">${bank}</span>
            </a>`;
        const photoCard = (u) => `
            <a href="${u.link}" target="_blank" rel="noopener" class="nbu__photo" style="background-image: url('${u.imageUrl}')">
                <span class="sh"></span>
                <span class="nm">${u.name}</span>
                <span class="ct">${u.courses.toLocaleString('en-IN')} courses</span>
            </a>`;
        const sec = document.createElement('div');
        sec.id = 'universities-section'; sec.className = 'nbu';
        sec.innerHTML = `
            <div class="nbu__head">
                <span class="cap"><svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/><path d="M22 10v6"/></svg></span>
                <h3 id="universities-heading">Top Universities</h3>
                <svg class="plane" viewBox="0 0 90 44"><path d="M4 40c14-4 24-10 34-20" stroke-dasharray="4 5" fill="none"/><path d="M52 4l30 6-22 12-4-8z" fill="#f6d88a" stroke="#e2932e"/><path d="M56 14l4 8" fill="none"/></svg>
            </div>
            <div class="nbu__grid">
                <div class="nbu__col l">${card(unis[0], 0)}${card(unis[1], 1)}</div>
                <div class="nbu__globe"></div>
                <div class="nbu__col r">${card(unis[2], 2)}${card(unis[3], 3)}</div>
            </div>
            <div class="nbu__stats">
                <svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 12h6M8 16h4"/><circle cx="17" cy="17" r="2.6" fill="#f6d88a" stroke="#e2932e"/><path d="M15.8 19l-0.6 3 1.8-1 1.8 1-0.6-3" fill="#f6d88a" stroke="#e2932e"/></svg>
                <span><b>2,50,000+</b> free courses</span><i></i><span><b>20,000+</b> with free certificates</span>
            </div>
            <div class="nbu__topgrid">
                ${moreUnis.map(u => photoCard(u)).join('')}
            </div>
            <div class="nbu__more">
                <button class="nbu__toggle" type="button" onclick="this.closest('.nbu').classList.toggle('is-open');this.textContent=this.closest('.nbu').classList.contains('is-open')?'Show Less ↑':'View More Universities ↓'">View More Universities ↓</button>
            </div>
            <div class="nbu__all">
                <div class="nbu__topgrid">
                    ${allUnis.slice(8).map(u => photoCard(u)).join('')}
                </div>
                <div class="nbu__redirect"><a href="https://www.classcentral.com/universities" target="_blank" rel="noopener">View All Universities<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></div>
            </div>`;
        academyXContainer.appendChild(sec);
        const universityMoreLink = sec.querySelector('.nbu__redirect a');
        universityMoreLink?.addEventListener('click', (event) => {
            if (!window.matchMedia?.('(max-width: 767px)').matches) return;
            event.preventDefault();
            const wasOpen = sec.classList.contains('is-open');
            if (!wasOpen) {
                sec.dataset.nbuScrollY = String(window.scrollY);
                sec.classList.add('is-open');
                universityMoreLink.textContent = 'Show Less ↑';
            } else {
                sec.classList.remove('is-open');
                universityMoreLink.innerHTML = 'View All Universities<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
            }
            const keepScroll = Number(sec.dataset.nbuScrollY || window.scrollY);
            requestAnimationFrame(() => window.scrollTo(0, keepScroll));
        });
    })();

    // Custom subjects section with subject.avif background
    (() => {
        const sec = document.createElement('div');
        sec.id = 'subjects-section';
        sec.className = 'subjects-hero-section';
        sec.innerHTML = `
            <div class="subjects-hero-bg">
                <img src="images/subject.avif" alt="" loading="lazy" class="subjects-hero-bg-img">
                <div class="subjects-hero-overlay"></div>
            </div>
            <div class="subjects-hero-content">
                <h3 id="subjects-heading" class="subjects-hero-title">Subjects</h3>
                <div id="subjects-wrapper" class="subjects-carousel-wrap">
                    <div id="subjects-grid" class="subjects-carousel">
                        ${subjectsData.map((subject, index) => `
                            <div class="subject-item subjects-card" data-subject-index="${index}">
                                <img src="${subject.imageUrl}" alt="${subject.name}" class="subjects-card-img" loading="lazy" fetchpriority="low">
                                <div class="subjects-card-body">
                                    <h2 class="subjects-card-name">${subject.name}</h2>
                                    <p class="subjects-card-desc">${subject.description}</p>
                                    <button class="view-details-subject-btn subjects-card-btn ${subject.buttonColor} ${subject.buttonHoverColor}" data-subject-index="${index}">View Details</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="subjects-hero-actions">
                    <a href="https://www.classcentral.com/subjects" target="_blank" class="subjects-view-all-btn">View All Subjects</a>
                </div>
            </div>
        `;
        academyXContainer.appendChild(sec);
    })();

    document.querySelectorAll('.subject-item, .view-details-subject-btn').forEach(el => {
        el.addEventListener('click', preventDoubleClick(function (e) {
            e.stopPropagation();
            const index = e.currentTarget.dataset.subjectIndex;
            const subject = subjectsData[index];
            if (subject) {
                const sentences = subject.details.split('. ').map(s => s.trim()).filter(Boolean);
                const overview = sentences.slice(0, 2).join('. ') + '.';
                const features = sentences.slice(2).map(sentence => `<li>${sentence.replace(/,$/, '')}</li>`).join('');

                itemSelectionContent.innerHTML = `
                    <div class="p-6 md:p-8">
                        <h3 class="text-3xl font-bold text-center mb-2 logo-font">${subject.name}</h3>
                        <p class="text-center text-gray-500 mb-6">${subject.description}</p>
                        <div class="bg-gray-50 p-6 rounded-2xl border text-left space-y-4">
                            <div>
                                <h4 class="font-bold text-gray-800 mb-2">Overview</h4>
                                <p class="text-gray-700">${overview}</p>
                            </div>
                            ${features ? `
                            <div>
                                <h4 class="font-bold text-gray-800 mb-2">Key Topics & Skills</h4>
                                <ul class="list-disc list-inside text-gray-700 space-y-1">${features}</ul>
                            </div>` : ''}
                        </div>
                        <a href="${subject.link}" target="_blank" class="block w-full text-center bg-black text-white font-bold py-3 px-6 rounded-lg hover:bg-gray-800 transition-colors button-animation mt-6">
                            Explore Courses
                        </a>
                    </div>`;
                ModalManager.open('itemSelectionModal');
            }
        }));
    });

    academyXContainer.querySelectorAll('.course-card').forEach(card => {
        card.addEventListener('click', (e) => { if (e.target.tagName.toLowerCase() !== 'a') { card.classList.toggle('expanded'); } });
    });
}


academySearchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    if (!searchTerm) {
        academySearchResults.innerHTML = '';
        return;
    }

    const allItems = [...platformCardData, ...academyXData.universities, ...aiCoursesData, ...subjectsData];
    const results = allItems.filter(item =>
        item.name.toLowerCase().includes(searchTerm) ||
        (item.description && item.description.toLowerCase().includes(searchTerm))
    );

    if (results.length > 0) {
        academySearchResults.innerHTML = `
            <div class="bg-white rounded-2xl shadow-lg border max-h-60 overflow-y-auto">
                ${results.slice(0, 10).map(item => `
                    <a href="${item.link}" target="_blank" class="block p-4 border-b hover:bg-gray-50 last:border-b-0 button-animation">
                        <p class="font-semibold text-gray-800">${item.name}</p>
                        ${item.description ? `<p class="text-sm text-gray-500">${item.description.substring(0, 60)}...</p>` : ''}
                    </a>
                `).join('')}
            </div>`;
    } else {
        academySearchResults.innerHTML = `<div class="text-center p-4 bg-white rounded-2xl shadow-lg border"><p class="text-gray-500">No results found.</p></div>`;
    }

    // Maintain focus on input after results update
    setTimeout(() => {
        if (document.activeElement !== academySearchInput) {
            academySearchInput.focus();
        }
    }, 0);
});

// Prevent input from losing focus when clicking on results container
academySearchResults.addEventListener('mousedown', (e) => {
    if (e.target.tagName !== 'A') {
        e.preventDefault();
    }
});

const mobileStudyToggle = document.getElementById('mobileStudyMaterialToggle');
const mobileStudySubmenu = document.getElementById('mobileStudySubmenu');
const mobileStudyChevron = document.getElementById('mobileStudyChevron');
const mobileGroupsToggle = document.getElementById('mobileGroupsToggle');
const mobileGroupsSubmenu = document.getElementById('mobileGroupsSubmenu');
const mobileGroupsChevron = document.getElementById('mobileGroupsChevron');

// Accordion toggle for Study Material with smooth animation
if (mobileStudyToggle && mobileStudySubmenu && mobileStudyChevron) {
    mobileStudyToggle.addEventListener('click', function () {
        const isHidden = mobileStudySubmenu.classList.contains('max-h-0');
        if (isHidden) {
            mobileStudySubmenu.classList.remove('max-h-0');
            mobileStudySubmenu.classList.add('max-h-60');
            mobileStudyChevron.classList.add('rotate-180');
        } else {
            mobileStudySubmenu.classList.add('max-h-0');
            mobileStudySubmenu.classList.remove('max-h-60');
            mobileStudyChevron.classList.remove('rotate-180');
        }
    });
}

// Accordion toggle for Join Groups with smooth animation
if (mobileGroupsToggle && mobileGroupsSubmenu && mobileGroupsChevron) {
    mobileGroupsToggle.addEventListener('click', function () {
        const isHidden = mobileGroupsSubmenu.classList.contains('max-h-0');
        if (isHidden) {
            mobileGroupsSubmenu.classList.remove('max-h-0');
            mobileGroupsSubmenu.classList.add('max-h-48');
            mobileGroupsChevron.classList.add('rotate-180');
        } else {
            mobileGroupsSubmenu.classList.add('max-h-0');
            mobileGroupsSubmenu.classList.remove('max-h-48');
            mobileGroupsChevron.classList.remove('rotate-180');
        }
    });
}

// --- Free Books Logic ---
const freeBookRules = {
    grab: {
        title: "Fair & Safe Rules for Grabbing",
        content: `<ul class="list-disc list-inside space-y-2"><li><b>First Come, First Served:</b> You get a 24-hour reservation to pick up the book.</li><li><b>Notifications:</b> Our team will notify you and the giver via WhatsApp to coordinate.</li><li><b>No-show Policy:</b> If you don't show up within the time slot, your reservation is released.</li><li><b>General Rules:</b> Pickups at Library Gate, Canteen, or Ground Entrance only. College ID verification is mandatory.</li></ul>`
    },
    give: {
        title: "Fair & Safe Rules for Giving",
        content: `<ul class="list-disc list-inside space-y-2"><li><b>Coordination:</b> Our team will contact you to arrange a collection time.</li><li><b>Handover:</b> Please hand over the book to our campus rep at one of the designated spots.</li><li><b>Verification:</b> Your College ID is required during handover for safety.</li><li><b>Community Spirit:</b> Thank you for contributing and helping a fellow student!</li></ul>`
    },
    swap: {
        title: "Fair & Safe Rules for Swapping",
        content: `<div class="rules-panel">
            <div class="relative">
                <button class="absolute top-2 right-2 close-rules text-gray-500 hover:text-gray-700 p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
                <ul class="list-disc list-inside space-y-2">
                    <li><b>Eligibility:</b> You must give a book first to become eligible to claim another.</li>
                    <li><b>Reservation:</b> You get a 24-hour reservation window to complete the swap.</li>
                    <li><b>Pickup/Delivery:</b> Arrange pickup at fixed spots or our team can assist with delivery.</li>
                    <li><b>General Rules:</b> College ID verification is mandatory for all parties.</li>
                </ul>
            </div>
        </div>`
    }
};

function renderFreeBookModal(type, bookDetails = null) { // Renamed from ascd.html
    let title = '';
    let bodyHTML = '';

    const headerHTML = (title) => `
        <div class="flex items-center justify-between p-4 border-b sticky top-0 bg-white/80 md:backdrop-blur-md z-10">
            <h2 class="text-xl font-bold flex-1">${title}</h2>
            <button id="closeFreeBookModalBtn" class="flex-shrink-0 bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-all button-animation ml-4" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </div>`;

    const commonFields = `
        <div><label class="font-semibold text-gray-700">Full Name</label><input name="fullName" required placeholder="Enter your full name" class="w-full p-2 border border-gray-300 rounded-md"/></div>
        <div><label class="font-semibold text-gray-700">Roll No.</label><input name="rollNo" required placeholder="Enter your college roll number" class="w-full p-2 border border-gray-300 rounded-md"/></div>
        <div><label class="font-semibold text-gray-700">Phone Number / WhatsApp</label><input name="phone" required placeholder="For coordination" class="w-full p-2 border border-gray-300 rounded-md"/></div>
        <div><label class="font-semibold text-gray-700">Email Address</label><input name="email" type="email" required placeholder="For confirmation" class="w-full p-2 border border-gray-300 rounded-md"/></div>
    `;

    const pickupBuddyFeature = `
        <div class="flex items-center gap-2 text-sm text-gray-700">
            <input name="pickupBuddy" type="checkbox"/>
            <button type="button" class="pickup-buddy-btn text-left hover:underline">
                <span>I am female, I prefer </span> 
                <span class="font-semibold text-black">Pickup Buddy Support.</span>
                <span class="font-bold text-black">ⓘ</span>
            </button>
        </div>`;

    const confirmation = `
        <div class="pt-4 space-y-2 border-t"><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I confirm the details are correct.</label><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I agree to NEXBOOK’s safety & privacy guidelines.</label></div>
     `;
    const rulesSection = (type) => `
        <div class="bg-gray-50 rounded-lg border mt-6">
            <button type="button" class="w-full p-4 text-left font-semibold flex justify-between items-center rules-collapsible-button" data-toggle="expand" data-controls="rules-free-content" aria-expanded="false">
                ${freeBookRules[type].title}
                <svg class="w-5 h-5 transition-transform" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" /></svg>
            </button>
            <div id="rules-free-content" class="expandable-content-wrapper" style="max-height: 0;">
                <div class="p-4 border-t text-gray-700 text-sm">${freeBookRules[type].content}</div>
            </div>
        </div>`;

    if (type === 'grab') {
        if (!bookDetails) {
            title = 'Available Free Books';
            // 🔥 Use merged books (hardcoded + Firestore)
            const allBooks = getMergedFreeBooks();
            bodyHTML = `<div class="p-8"><div class="space-y-4" id="free-book-list">${allBooks.map(book => {
                const claimButtonHTML = book.claimed
                    ? `<button class="bg-gray-200 text-gray-500 font-semibold py-2 px-4 rounded-lg cursor-not-allowed" disabled>Booked</button>`
                    : `<button class="claim-free-book-btn bg-green-100 text-green-800 hover:bg-green-200 font-semibold py-2 px-4 rounded-lg button-animation" data-is-firestore="${book.isFirestore || false}">Claim</button>`;
                const swapLabelHTML = book.isSwap
                    ? `<span class="text-xs font-semibold text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full inline-block mt-1">Swap</span>`
                    : '';

                return `
                <div class="bg-white rounded-xl shadow-sm overflow-hidden border flex justify-between items-center p-4" data-book-id="${book.id}">
                    <div>
                        <h4 class="font-bold text-md">${book.title}</h4>
                        <p class="text-gray-600 text-sm">by ${book.author}</p>
                        ${swapLabelHTML}
                    </div>
                    <div class="flex items-center gap-2">
                        ${claimButtonHTML}
                    </div>
                </div>`;
            }).join('')}
            </div></div>`;
        } else {
            title = 'Grab a Free Book';
            bodyHTML = `<form id="freeBookForm" class="grid md:grid-cols-2 gap-x-12 gap-y-8 p-8">
                <input type="hidden" name="bookId" value="${bookDetails.id}">
                <div class="space-y-6 md:border-r md:pr-12">
                    <h3 class="text-xl font-bold">Order Summary</h3>
                    <div class="bg-gray-50 border rounded-xl p-4 space-y-2">
                        <h4 class="font-bold text-lg">${bookDetails.title}</h4>
                        <p class="text-sm text-gray-500">by ${bookDetails.author}</p>
                    </div>
                    <div class="space-y-2 border-t pt-4">
                        <div class="flex justify-between"><span>Item Price</span><span class="text-green-600 font-bold">FREE</span></div>
                        <div class="flex justify-between items-center"><span>Pickup Charges</span><span class="text-green-600 font-bold">FREE</span></div>
                        <div class="flex justify-between font-bold text-lg border-t pt-2 mt-2"><span>Total Amount</span><span>FREE</span></div>
                    </div>
                </div>
                <div class="space-y-4">${commonFields}
                    <div><label class="font-semibold text-gray-700">Quantity</label><p class="w-full p-2 border-gray-200 rounded-md font-bold text-lg">1</p></div>
                    <div><label class="font-semibold text-gray-700">Pickup Location (College)</label><select name="pickupLocation" class="w-full p-2 border border-gray-300 rounded-md"><option>Library Entrance</option><option>Cafeteria</option><option>Main Gate</option></select></div>
                    ${pickupBuddyFeature}${confirmation}
                    <button type="submit" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Place Order Now</button>
                    <button type="button" id="addToBackpackBtnFree" class="w-full h-12 mt-3 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-lg font-semibold flex items-center justify-center button-animation">Add to Backpack</button>
                    ${rulesSection('grab')}
                </div>
            </form>`;
        }
    } else if (type === 'give' || type === 'swap') {
        title = type === 'give' ? 'Give a Free Book' : 'Swap a Book';
        const buttonText = type === 'give' ? 'List for Donation' : 'List for Swap';
        const timeOptions = ['9 AM', '9:30 AM', '10 AM', '10:30 AM', '11 AM', '11:30 AM', '12 PM', '12:30 PM', '1 PM', '1:30 PM', '2 PM'];
        const timeSelectorHTML = `
            <div class="segmented-control" id="time-selector-freebook">
                ${timeOptions.map((time, index) => `<button type="button" class="segment ${index === 0 ? 'active' : ''}" data-value="${time}">${time}</button>`).join('')}
            </div>
            <input type="hidden" name="pickupTime" id="pickupTimeInput" value="${timeOptions[0]}">`;

        bodyHTML = `<form id="freeBookForm" class="p-8 space-y-4">
             <div><label class="font-semibold text-gray-700">Book Title</label><input name="bookTitle" id="freeBookTitle" required placeholder="e.g. University Physics" class="w-full p-2 border border-gray-300 rounded-md"/></div>
             <div><label class="font-semibold text-gray-700">Author</label><input name="author" id="freeBookAuthor" required placeholder="e.g. Young & Freedman" class="w-full p-2 border border-gray-300 rounded-md"/></div>
             ${commonFields} 
             <div><label class="font-semibold text-gray-700">Quantity</label><input name="quantity" type="number" required placeholder="e.g. 1" value="1" min="1" class="w-full p-2 border border-gray-300 rounded-md"/></div>
             ${type === 'give' ? `
                <div><label class="font-semibold text-gray-700">Hand Over Location</label><select name="pickupLocation" class="w-full p-2 border border-gray-300 rounded-md"><option>Library Entrance</option><option>Cafeteria</option><option>Main Gate</option></select></div>
                <div class="grid grid-cols-1 gap-4">
                    <div><label class="font-semibold text-gray-700">Pickup Date</label><input name="pickupDate" type="date" required class="w-full p-2 border border-gray-300 rounded-md"/></div>
                    <div><label class="font-semibold text-gray-700">Pickup Time</label>${timeSelectorHTML}</div>
                </div>
                <small class="text-gray-500 block text-center">Your selected date and time will be confirmed by our team.</small>
             ` : `
                <div><label class="font-semibold text-gray-700">Pickup Location (College)</label><select name="pickupLocation" class="w-full p-2 border border-gray-300 rounded-md"><option>Library Entrance</option><option>Cafeteria</option><option>Main Gate</option></select></div>
             `}
             <div><label class="font-semibold text-gray-700">Book Condition</label><select name="condition" class="w-full p-2 border border-gray-300 rounded-md"><option>New</option><option>Like New</option><option>Used</option></select></div>
             <div>
                <label class="font-semibold text-gray-700 block mb-2">Book Photo</label>
                <div id="freeBookImgUploadWrapper"
                    style="border:2px dashed #d1d5db;border-radius:12px;padding:32px 16px;text-align:center;cursor:pointer;position:relative;background-color:#f9fafb;transition:border-color 0.2s;"
                    onclick="document.getElementById('freeBookImgInput').click()"
                    onmouseenter="this.style.borderColor='#3b82f6'" onmouseleave="this.style.borderColor='#d1d5db'">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="1.5" style="margin:0 auto 8px;display:block;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <p style="color:#6b7280;font-size:13px;font-weight:600;">Tap to add a book photo</p>
                    <p style="color:#9ca3af;font-size:11px;margin-top:3px;">JPG · PNG · WEBP · Max 10 MB</p>
                </div>
                <input type="file" id="freeBookImgInput" accept="image/*" style="display:none;" required
                       data-imgbb-upload data-imgbb-wrapper="freeBookImgUploadWrapper" data-imgbb-hidden="freeBookImgUrl">
                <input type="hidden" id="freeBookImgUrl" name="imageUrl" required>
             </div>
             ${pickupBuddyFeature}${confirmation}
             <button type="submit" class="w-full h-12 text-lg bg-orange-500 text-white rounded-lg font-semibold button-animation">${buttonText}</button>
             <button type="button" id="addToBackpackBtnGive" class="w-full h-12 mt-3 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-lg font-semibold flex items-center justify-center button-animation">Add to Backpack</button>
             ${rulesSection(type)}
         </form>`;
    }

    freeBookModalContent.innerHTML = headerHTML(title) + `<div class="flex-grow overflow-y-auto">${bodyHTML}</div>`;
    ModalManager.open('freeBookModal');

    const backpackFreeBtn = document.getElementById('addToBackpackBtnFree');
    if (backpackFreeBtn) {
        backpackFreeBtn.onclick = preventDoubleClick(function () {
            // Only mark as FREE if it's genuinely a free book flow.
            // The bookDetails object for a paid book won't have a price of 0.
            const isTrulyFree = bookDetails.price === 0 || bookDetails.price === 'FREE';
            const item = isTrulyFree ? { ...bookDetails, price: 'FREE' } : bookDetails;
            addToBackpack(item);
        });
    }
    freeBookModalContent.querySelectorAll('.pickup-buddy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            ModalManager.open('pickupBuddyModal');
        });
    });

    freeBookModalContent.querySelectorAll('.rules-collapsible-button').forEach(btn => {
        btn.addEventListener('click', preventDoubleClick(function (e) {
            const isExpanding = e.currentTarget.getAttribute('aria-expanded') === 'false';
            e.currentTarget.setAttribute('aria-expanded', isExpanding);
            const panel = e.currentTarget.nextElementSibling;
            panel.classList.toggle('expanded');
            const content = document.getElementById('rules-free-content');
            if (isExpanding) {
                content.style.maxHeight = content.scrollHeight + 'px';
            } else {
                content.style.maxHeight = '0px';
            }
        }));
    });

    const form = freeBookModalContent.querySelector('#freeBookForm');
    if (form) {
        // Wire up imgbb image upload for free book photo
        const imgInput = form.querySelector('#freeBookImgInput');
        const imgWrapper = form.querySelector('#freeBookImgUploadWrapper');
        const hiddenImg = form.querySelector('#freeBookImgUrl');
        const submitBtn = form.querySelector('button[type="submit"]');
        if (imgInput && imgWrapper && typeof window.setupImgbbUpload === 'function') {
            window.setupImgbbUpload({ inputEl: imgInput, wrapperEl: imgWrapper, hiddenInputEl: hiddenImg, submitBtn });
        }

        // Removed old form handler - Firebase handler will take over
        // form.onsubmit = preventDoubleClick(e => { ... });
    }

    if (type === 'grab' && !bookDetails) { // In the list view
        freeBookModalContent.querySelectorAll('.claim-free-book-btn').forEach(btn => {
            btn.addEventListener('click', preventDoubleClick(function (e) {
                const bookId = e.target.closest('[data-book-id]').dataset.bookId;
                const isFirestore = e.target.dataset.isFirestore === 'true';

                // 🔥 Find book from merged list
                const allBooks = getMergedFreeBooks();
                const book = allBooks.find(b => b.id === bookId);

                if (!book) {
                    alert('Book not found!');
                    return;
                }

                // If it's a Firestore book, we can update it later
                // For now, just open the claim form
                renderFreeBookModal('grab', book);
            }));
        });
    }

    const timeSelector = freeBookModalContent.querySelector('#time-selector-freebook');
    if (timeSelector) {
        const timeInput = freeBookModalContent.querySelector('#pickupTimeInput');
        timeSelector.addEventListener('click', (e) => {
            if (e.target.classList.contains('segment')) {
                const activeEl = timeSelector.querySelector('.active');
                if (activeEl) activeEl.classList.remove('active');
                e.target.classList.add('active');
                if (timeInput) timeInput.value = e.target.dataset.value;
            }
        });
    }
}

// --- NEW MODAL RENDERERS ---
async function renderBackpackModal(user) {
    if (!user) {
        myBackpackContent.innerHTML = `<div class="text-center text-gray-500 py-16">Please log in to see your backpack.</div>`;
        return;
    }

    myBackpackContent.innerHTML = `<div class="flex items-center justify-center h-48"><div class="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>`;

    try {
        const backpackSnapshot = await db.collection('backpacks').where('ownerUid', '==', user.uid).orderBy('timestamp', 'desc').get();

        if (backpackSnapshot.empty) {
            myBackpackContent.innerHTML = `<div class="text-center text-gray-500 py-16">
                <svg class="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 9h16v11a2 2 0 01-2 2H6a2 2 0 01-2-2V9z" /><path stroke-linecap="round" stroke-linejoin="round" d="M9 9V4a3 3 0 013-3h0a3 3 0 013 3v5" /></svg>
                <h3 class="mt-2 text-lg font-medium text-gray-900">Your backpack is empty</h3>
                <p class="mt-1 text-sm text-gray-500">Add some books to get started.</p>
            </div>`;
            return;
        }

        let backpackHTML = '<div class="space-y-4">';
        let backpackItems = [];
        backpackSnapshot.forEach(doc => {
            const item = doc.data();
            backpackItems.push({ id: doc.id, ...item });
            backpackHTML += `
                <div class="bg-white rounded-xl shadow-sm border flex justify-between items-center p-4">
                    <div>
                        <h4 class="font-bold text-md">${item.title}</h4>
                        <p class="text-gray-600 text-sm">by ${item.author || 'N/A'}</p>
                        <p class="font-bold text-black mt-1 font-roboto">${(item.price === 'FREE' || item.price === 0) ? 'FREE' : '₹' + item.price}</p>
                    </div>
                    <button class="remove-from-backpack-btn bg-red-100 text-red-700 hover:bg-red-200 font-semibold py-2 px-3 rounded-lg button-animation" data-id="${doc.id}">
                        Remove
                    </button>
                </div>
            `;
        });
        backpackHTML += '</div><div class="mt-8 pt-4 border-t"><button id="backpackCheckoutBtn" class="w-full h-12 text-lg bg-green-500 text-white rounded-lg font-semibold button-animation">Checkout All Items</button></div>';
        myBackpackContent.innerHTML = backpackHTML;

        // Add event listener for remove buttons
        myBackpackContent.querySelectorAll('.remove-from-backpack-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const docId = this.dataset.id;
                showConfirmation({
                    title: 'Remove Item?',
                    message: 'Are you sure you want to remove this item from your backpack?',
                    confirmText: 'Yes, Remove',
                    onConfirm: async () => {
                        await db.collection('backpacks').doc(docId).delete();
                        showToast('Item removed from backpack.');
                        renderBackpackModal(user); // Re-render the modal
                    }
                });
            });
        });

        // Add event listener for checkout button
        document.getElementById('backpackCheckoutBtn').addEventListener('click', () => {
            renderBackpackCheckoutModal(backpackItems);
            ModalManager.open('backpackCheckoutModal');
        });

    } catch (error) {
        console.error("Error fetching backpack:", error);
        myBackpackContent.innerHTML = `<div class="text-center text-red-500 py-16">Could not load your backpack. Please try again.</div>`;
    }
}

function renderBackpackCheckoutModal(backpackItems) {
    const content = document.getElementById('backpackCheckoutModalContent');
    const totalAmount = backpackItems.reduce((acc, item) => acc + (Number(item.price) || 0), 0);
    const getNextDeliveryDates = () => {
        const dates = []; let today = new Date();
        for (let i = 0; i < 14 && dates.length < 2; i++) {
            let nextDate = new Date(today); nextDate.setDate(today.getDate() + i);
            const day = nextDate.getDay(); if (day === 1 || day === 4) { dates.push(nextDate.toDateString()); }
        } return dates;
    };
    const deliveryDates = getNextDeliveryDates();

    content.innerHTML = `
        <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 md:backdrop-blur-md z-10">
            <h2 class="text-2xl font-bold">Backpack Checkout</h2>
            <button id="closeBackpackCheckoutBtn" class="bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 button-animation" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </div>
        <div class="flex-grow p-8 overflow-y-auto">
            <form id="backpackCheckoutForm" class="grid md:grid-cols-2 gap-x-12 gap-y-8">
                <div class="space-y-6 md:border-r md:pr-12">
                    <h3 class="text-xl font-bold">Order Summary (${backpackItems.length} items)</h3>
                    <div class="bg-gray-50 border rounded-xl p-4 space-y-2 max-h-48 overflow-y-auto">
                        ${backpackItems.map(item => `<div class="flex justify-between text-sm"><p>${item.title}</p><p class="font-roboto">${item.price === 'FREE' ? 'FREE' : '₹' + item.price}</p></div>`).join('')}
                    </div>
                    <div class="space-y-2 border-t pt-4">
                        <div class="flex justify-between"><span>Subtotal</span><span class="font-roboto">₹${totalAmount}</span></div>
                        <div class="flex justify-between items-center"><span>Delivery Charges</span><span class="text-green-600 font-bold">FREE</span></div>
                        <div class="flex justify-between font-bold text-lg border-t pt-2 mt-2"><span>Total Amount</span><span class="font-roboto">₹${totalAmount}</span></div>
                    </div>
                </div>
                <div class="space-y-4">
                    <div><label class="font-semibold text-gray-700">Full Name</label><input name="fullName" required placeholder="Enter your full name" class="w-full p-2 border border-gray-300 rounded-md"/></div>
                    <div><label class="font-semibold text-gray-700">Phone Number / WhatsApp</label><input name="phone" required placeholder="For delivery updates" class="w-full p-2 border border-gray-300 rounded-md"/></div>
                    <div><label class="font-semibold text-gray-700">Email Address</label><input name="email" type="email" required placeholder="For order confirmation" class="w-full p-2 border border-gray-300 rounded-md"/></div>
                    <div><label class="font-semibold text-gray-700">Delivery Location (College)</label><select name="deliveryLocation" class="w-full p-2 border border-gray-300 rounded-md"><option>Library Entrance</option><option>Cafeteria</option><option>Main Gate</option></select></div>
                    <div><label class="font-semibold text-gray-700">Delivery Date</label><div class="grid grid-cols-2 gap-4">${deliveryDates.map(date => `<label class="flex-1"><input type="radio" name="deliveryDate" value="${date}" required class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-black cursor-pointer">${date}</div></label>`).join('')}</div></div>
                    <div><label class="font-semibold text-gray-700">Payment Method</label><div class="grid grid-cols-2 gap-4"><label class="flex-1"><input type="radio" name="paymentMethod" value="POD" checked class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-black cursor-pointer">Pay on Delivery</div></label><label class="flex-1"><input type="radio" name="paymentMethod" value="Online" class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-black cursor-pointer">Pay Online</div></label></div></div>
                    <div class="pt-4 space-y-2"><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I confirm the details are correct.</label></div>
                    <button type="submit" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Place Order</button>
                </div>
            </form>
        </div>
    `;
}

// --- MAIN INITIALIZATION FUNCTION ---
function initialize() {
    renderMajors();
    renderSyllabusModal();
    renderPyqModal();
    renderPracticalsModal();
    renderAssignmentsModal();
    renderNotesModal();
    renderAcademyX(); // This will now use the new grid-based expander
    initializeExpandableSections();
    ModalManager.init();

    // NEW: Hamburger Menu Install App Button - Direct PWA Install
    const menuInstallAppBtn = document.getElementById('menuInstallApp');
    if (menuInstallAppBtn) {
        menuInstallAppBtn.addEventListener('click', async () => {
            console.log('[Install Button] Clicked');

            // Close hamburger menu first
            const mobileNav = document.getElementById('mobile-nav');
            if (mobileNav) {
                mobileNav.classList.remove('open');
            }

            // Call install function (stub will wait if needed)
            if (typeof window.installPWA === 'function') {
                console.log('[Install Button] Calling window.installPWA()');
                await window.installPWA();
            } else {
                console.error('[Install Button] window.installPWA not defined');
                if (typeof showToast === 'function') {
                    showToast('⚠️ Please refresh the page and try again');
                }
            }
        });
    }

    // NEW: Install App Modal Logic
    const openInstallModalBtn = document.getElementById('openInstallModalBtn');
    if (openInstallModalBtn) {
        openInstallModalBtn.addEventListener('click', () => {
            ModalManager.open('installAppModal');
        });
    }

    const modalInstallBtn = document.getElementById('modalInstallBtn');
    if (modalInstallBtn) {
        modalInstallBtn.addEventListener('click', async () => {
            if (window.deferredPrompt) {
                // PWA install prompt available
                window.deferredPrompt.prompt();
                const { outcome } = await window.deferredPrompt.userChoice;
                if (outcome === 'accepted') {
                    console.log('✅ User accepted the install prompt');
                    localStorage.setItem('pwa-installed', 'true');
                    showToast('NEXBOOKinstalled successfully! 🎉');
                    ModalManager.close('installAppModal');
                } else {
                    console.log('❌ User dismissed the install prompt');
                }
                window.deferredPrompt = null;
            } else {
                // No install prompt available - show instructions
                const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
                const isAndroid = /Android/.test(navigator.userAgent);

                if (isIOS) {
                    showSuccessModal(
                        'Install NEXBOOKon iOS',
                        'Follow these steps',
                        '1. Tap the Share button (⬆️) in Safari\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" to install NEXBOOK'
                    );
                } else if (isAndroid) {
                    showSuccessModal(
                        'Install NEXBOOKon Android',
                        'Follow these steps',
                        '1. Tap the menu (⋮) in Chrome\n2. Tap "Add to Home screen" or "Install app"\n3. Tap "Add" or "Install"'
                    );
                } else {
                    showToast('Please use Chrome, Edge, or Safari to install this app', true);
                }
                ModalManager.close('installAppModal');
            }
        });
    }

    const modalCancelInstallBtn = document.getElementById('modalCancelInstallBtn');
    if (modalCancelInstallBtn) {
        modalCancelInstallBtn.addEventListener('click', () => {
            ModalManager.close('installAppModal');
        });
    }

}

document.querySelectorAll('.essential-buy-btn').forEach(btn => {
    btn.addEventListener('click', preventDoubleClick(function (e) {
        const item = e.currentTarget.dataset.item;
        const price = e.currentTarget.dataset.price;
        handleEssentialAction('buy', item, price);
    }));
});

document.querySelectorAll('.essential-sell-btn').forEach(btn => {
    btn.addEventListener('click', preventDoubleClick(function (e) {
        const item = e.currentTarget.dataset.item;
        handleEssentialAction('sell', item);
    }));
});

document.querySelectorAll('.freebook-action-btn').forEach(btn => {
    btn.addEventListener('click', preventDoubleClick(function () {
        renderFreeBookModal(btn.dataset.action);
    }));
});

const claimNowBtn = document.getElementById('claim-now-btn');
if (claimNowBtn) {
    claimNowBtn.addEventListener('click', preventDoubleClick(function () {
        renderFreeBookModal('grab');
    }));
}

const claimNowImgLink = document.getElementById('claim-now-img-link');
if (claimNowImgLink) {
    claimNowImgLink.addEventListener('click', preventDoubleClick(function (e) {
        e.preventDefault();
        renderFreeBookModal('grab');
    }));
}

// Trading Simplified Card Logic (Overlay removed as per request)
// The "View Steps" button inside the card now handles the expand/collapse functionality.
// No additional JavaScript is needed for the card itself.

// --- ONE-TIME INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Initialize history state to prevent website close on back button
    if (!history.state || !history.state.home) {
        history.replaceState({ home: true }, '', window.location.pathname);
    }

    document.getElementById('logoLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const openRequestBookModal = () => {
        if (window.ModalManager?.open) {
            window.ModalManager.open('requestModal');
        }
    };
    window.openRequestBookModal = openRequestBookModal;

    document.getElementById('requestBookBtnNav')?.addEventListener('click', preventDoubleClick(openRequestBookModal));
    document.getElementById('requestBookBtnHero')?.addEventListener('click', preventDoubleClick(openRequestBookModal));

    document.getElementById('postRequestBtn')?.addEventListener('click', preventDoubleClick(function () {
        ModalManager.close('requestModal');
        showToast('Your book request has been posted!');
    }));

    document.getElementById('sellBookBtnHero')?.addEventListener('click', preventDoubleClick(() => { renderSellForm('Book'); ModalManager.open('sellBookModal'); }));
    const sellBookFooter = document.querySelector('.sell-book-footer');
    if (sellBookFooter) {
        sellBookFooter.addEventListener('click', preventDoubleClick(function (e) {
            e.preventDefault();
            renderSellForm('Book');
            renderSellForm('Book');
            ModalManager.open('sellBookModal');
        }));
    }

    document.getElementById('syllabusBtn')?.addEventListener('click', preventDoubleClick(() => ModalManager.open('syllabusModal')));
    document.getElementById('pyqBtn')?.addEventListener('click', preventDoubleClick(() => openUnifiedModal('pyq')));
    document.getElementById('practicalsBtn')?.addEventListener('click', preventDoubleClick(() => openUnifiedModal('practicals')));
    document.getElementById('assignmentsBtn')?.addEventListener('click', preventDoubleClick(() => openUnifiedModal('assignments')));
    document.getElementById('notesBtn')?.addEventListener('click', preventDoubleClick(() => openUnifiedModal('notes')));
    document.getElementById('timeTableBtn')?.addEventListener('click', preventDoubleClick(() => ModalManager.open('timeTableModal')));

    // New Modal Listeners - with null checks to prevent errors
    const myOrdersBtnMobile = document.getElementById('myOrdersBtnMobile');
    if (myOrdersBtnMobile) {
        myOrdersBtnMobile.onclick = preventDoubleClick(() => { renderOrdersModal(currentUser); ModalManager.open('myOrdersModal'); });
    }
    const myBackpackBtnMobile = document.getElementById('myBackpackBtnMobile');
    if (myBackpackBtnMobile) {
        myBackpackBtnMobile.onclick = preventDoubleClick(() => { renderBackpackModal(currentUser); ModalManager.open('myBackpackModal'); });
    }

    // --- NEW: Profile Dashboard Logic ---
    /* MOVED TO TOP OF SCRIPT - Duplicate function removed, using the main one at line 8002 */

    function handleEssentialAction(action, item, price) {
        if (action === 'buy') {
            // BUY: Show out-of-stock message
            showSuccessModal(
                "Out of Stock",
                item,
                "Thank you for your interest in our college essentials! Unfortunately, this item is currently out of stock. We are working to restock it as soon as possible. Please check back soon. Thank you for your patience."
            );
            return;
        } else if (action === 'sell') {
            // SELL: Show size selection then form
            const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
            const itemSelectionContent = document.querySelector('#itemSelectionModal .modal-content');

            itemSelectionContent.innerHTML = `
                 <div class="p-8">
                    <h3 class="text-2xl font-bold text-center mb-1">Select Size</h3>
                    <p class="text-center text-gray-600 mb-6">For ${item}</p>
                    <div class="flex flex-wrap justify-center gap-4">
                        ${sizes.map(size => `<button class="size-btn bg-gray-100 text-gray-800 font-semibold py-4 px-6 rounded-lg hover:bg-black hover:text-white transition-colors button-animation" data-size="${size}">${size}</button>`).join('')}
                    </div>
                </div>
            `;

            ModalManager.open('itemSelectionModal');

            itemSelectionContent.querySelectorAll('.size-btn').forEach(btn => {
                btn.onclick = preventDoubleClick(function () {
                    const selectedSize = btn.dataset.size;
                    ModalManager.close('itemSelectionModal');

                    // Show sell form
                    renderSellForm(item, { size: selectedSize });
                    ModalManager.open('sellBookModal');
                });
            });
        }
    }

    // Wire up Essentials buttons to Size Selection flow
    document.querySelectorAll('.essential-buy-btn').forEach(btn => {
        btn.addEventListener('click', preventDoubleClick(function () {
            const item = btn.dataset.item;
            const price = parseInt(btn.dataset.price, 10) || 0;
            handleEssentialAction('buy', item, price);
        }));
    });

    document.querySelectorAll('.essential-sell-btn').forEach(btn => {
        btn.addEventListener('click', preventDoubleClick(function () {
            const item = btn.dataset.item;
            handleEssentialAction('sell', item);
        }));
    });

    // Counter Animation Function
    function animateCounter(element, target, duration = 2000) {
        if (!element) return;

        const startTime = performance.now();
        const formatNumber = (value) => Math.floor(value).toLocaleString('en-IN');

        const step = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = target * easedProgress;
            element.textContent = formatNumber(currentValue);

            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                element.textContent = formatNumber(target);
            }
        };

        window.requestAnimationFrame(step);
    }

    // Initialize counter animations when elements come into view
    function initCounterAnimations() {
        const counterElements = document.querySelectorAll('.counter-number');
        if (!counterElements.length) return;

        const runCounter = (element) => {
            if (!element || element.dataset.counterAnimated === 'true') return;
            const target = parseInt(element.dataset.target, 10);
            if (Number.isNaN(target)) return;
            element.dataset.counterAnimated = 'true';
            animateCounter(element, target);
        };

        if (!('IntersectionObserver' in window)) {
            counterElements.forEach(runCounter);
            return;
        }

        const observerOptions = {
            threshold: 0.15,
            rootMargin: '0px 0px -40px 0px'
        };

        const counterObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    runCounter(entry.target);
                    counterObserver.unobserve(entry.target);
                }
            });
        }, observerOptions);

        counterElements.forEach(element => {
            counterObserver.observe(element);
            const rect = element.getBoundingClientRect();
            const inViewport = rect.top < window.innerHeight && rect.bottom > 0;
            if (inViewport) {
                runCounter(element);
                counterObserver.unobserve(element);
            }
        });
    }

    // Initialize counter animations
    initCounterAnimations();

    // --- Thinkly AI Chat Inline Logic ---
    const thinklyAiHero = document.getElementById('thinkly-ai-hero');
    const aiTab = document.getElementById('aiTab');

    if (!thinklyAiHero) {
        console.error('❌ Thinkly AI Hero element not found!');
    } else {
        console.log('✅ Thinkly AI Hero element found');
    }

    function initializeThinklyAiChat() {
        if (!thinklyAiHero) {
            console.error('❌ Cannot initialize Thinkly AI - element missing');
            return;
        }

        const mainContainer = thinklyAiHero.querySelector('#mainContainer');
        const searchBarWrapper = thinklyAiHero.querySelector('#searchBarWrapper');
        const searchInput = thinklyAiHero.querySelector('#searchInput');
        const sendButton = thinklyAiHero.querySelector('#sendBtn');
        const chatOutput = thinklyAiHero.querySelector('#chatOutput');
        const clearChatButton = thinklyAiHero.querySelector('#clearChatButton');
        const expandButton = thinklyAiHero.querySelector('#expandButton');
        const closeButton = thinklyAiHero.querySelector('#closeButton');
        const expandedView = thinklyAiHero.querySelector('#expandedView');
        const expandedChatOutput = thinklyAiHero.querySelector('#expandedChatOutput');
        const expandedSearchInput = thinklyAiHero.querySelector('#expandedSearchInput');
        const expandedSendButton = thinklyAiHero.querySelector('#expandedSendButton');

        // Debug: Check if close button exists
        if (!closeButton) {
            console.error('❌ Close button not found!');
        } else {
            console.log('✅ Close button found:', closeButton);
        }

        // --- NEW: Predefined AI responses for pills (No AI tokens used) ---
        const aboutNEXBOOKResponses = {
            'what-is-nexbook': "NEXBOOK is your complete academic companion - 5000+ free PDFs, book marketplace, NEX social platform, unlimited AI tools (NEX AI + Thinkly AI), 2.5L+ free courses, and everything you need for college. Built by a student, for students. All free! 🎓",
            'how-to-buy': "Browse our Book Marketplace, find the book you need, click 'Buy Now'. Your payment is held securely until you receive and verify the book. Only when you're satisfied, the seller gets paid. Safe, simple, student-friendly! 📚",
            'how-to-sell': "Click 'Sell Books' → Upload book details & photos → Set your price → List it! When a student buys, you'll get notified. Meet them, hand over the book, and get paid once they confirm. Easy money from old books! 💰",
            'is-it-safe': "100% safe! Our Trust-First system holds payments until you verify the book. Only verified students can join. No scams, no fake profiles. Plus, NEX is invite-only - real students only. Your safety is our priority! ✅🔒",
            'what-is-nex': "NEX is India's first invite-only student social platform! Think WhatsApp + Instagram + Facebook + LinkedIn + Twitter - all in ONE app, but only for verified students. Post stories, chat instantly, join events, showcase skills, find collaborators. Live 3D campus map, Ghost Mode for privacy, and premium UI. No spam, no fake IDs - just real campus connections! 🚀",
            'what-are-mind-maps': "Mind Maps are visual study tools that help you understand complex topics easily! They show connections between concepts using diagrams, colors, and images. Perfect for quick revision and better memory retention. We have tons of ready-made mind maps for all subjects - just download and study smarter! 🧠✨",
            'thinkly-ai-features': "Thinkly AI se literally sab kuch kar sakte hai! 🔥\n\n📝 Assignment stuck? Ask Thinkly\n🎨 Diagram chahiye? Generate karo\n📚 Notes bore kar rahe? Summary banwao\n❓ Questions practice karni hai? AI quiz generate karo\n🧠 Concept samajh nahi aa raha? Explain karwao\n📖 Study plan chahiye? Personalized plan ready!\n\nUnlimited chat, unlimited images, unlimited help - sab FREE! 💯"
        };

        const pillTextToKey = {
            'what is nexbook?': 'what-is-nexbook',
            'how to buy books?': 'how-to-buy',
            'how to sell books?': 'how-to-sell',
            'is it safe?': 'is-it-safe',
            'what is nex?': 'what-is-nex',
            'what are mind maps?': 'what-are-mind-maps',
            'thinkly ai se kya kar sakte hain?': 'thinkly-ai-features'
        };

        const getPillKey = (text = '') => pillTextToKey[text.trim().toLowerCase()] || null;
        const resolvePillResponse = (pillKey, pillText = '') => {
            const normalizedKey = pillKey || getPillKey(pillText);
            return normalizedKey ? aboutNEXBOOKResponses[normalizedKey] : null;
        };

        const addAiMessage = (htmlContent) => {
            if (!mainContainer.classList.contains('is-chatting')) {
                mainContainer.classList.add('is-chatting');
                mainContainer.classList.remove('UAbVe');
            }
            chatHistory.push({ type: 'ai', text: htmlContent });
            renderChat();
        };

        const expandSearchBar = () => {
            // 🔥 RESTORED OLD BEHAVIOR: Expand inline first (not fullscreen)
            console.log('🚀 searchBarWrapper clicked - expanding inline!');

            if (!mainContainer.classList.contains('UAbVe') && chatHistory.length === 0) {
                mainContainer.classList.add('UAbVe');
                mainContainer.classList.add('is-chatting');
                searchInput.focus();
            }
        };

        const collapseSearchBar = () => {
            if (searchInput.value === '' && chatHistory.length === 0) {
                mainContainer.classList.remove('UAbVe');
            }
        };

        // --- MARKDOWN PARSER (AI Messages Only) ---
        const parseMarkdown = (text) => {
            if (!text) return '';

            // 📊 Parse Markdown Tables (with scrollable wrapper)
            text = text.replace(/\|(.*?)\|\n\|[-:\s|]+\|\n((\|.*?\|\n?)+)/g, (match, headers, rows) => {
                const headerCells = headers.split('|').filter(h => h.trim()).map(h => `<th>${h.trim()}</th>`).join('');
                const rowsArray = rows.trim().split('\n');
                const bodyRows = rowsArray.map(row => {
                    const cells = row.split('|').filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join('');
                    return `<tr>${cells}</tr>`;
                }).join('');
                return `<div class="ai-table-scroll"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;
            });

            // Bold (**text**)
            text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

            // Headings
            text = text.replace(/^### (.*)$/gim, '<h3 class="text-lg font-semibold mb-2 mt-3">$1</h3>');
            text = text.replace(/^## (.*)$/gim, '<h2 class="text-xl font-bold mb-2 mt-3">$1</h2>');
            text = text.replace(/^# (.*)$/gim, '<h1 class="text-2xl font-bold mb-3 mt-4">$1</h1>');

            // Ordered list (1. 2. 3.)
            text = text.replace(/^(\d+)\. (.*)$/gim, '<li class="ml-4">$2</li>');
            text = text.replace(/(<li class="ml-4">.*<\/li>)/gim, '<ol class="list-decimal ml-4 space-y-1">$1</ol>');

            // Bullet list (• or -)
            text = text.replace(/^[•\-] (.*)$/gim, '<li class="ml-4">$1</li>');
            text = text.replace(/(<li class="ml-4">.*<\/li>)/gim, '<ul class="list-disc ml-4 space-y-1">$1</ul>');

            // Code blocks (```code```)
            text = text.replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-100 p-2 rounded text-sm overflow-x-auto my-2"><code>$1</code></pre>');

            // Inline code (`code`)
            text = text.replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1 py-0.5 rounded text-sm">$1</code>');

            // Line breaks (preserve \n\n as paragraph breaks)
            text = text.replace(/\n\n/g, '<br><br>');
            text = text.replace(/\n/g, '<br>');

            return text;
        };

        const escapeThinklyHtml = (text = '') => String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

        const stabilizeStreamingMarkdown = (text = '') => {
            let safeText = String(text || '');

            const fencedCodeCount = (safeText.match(/```/g) || []).length;
            if (fencedCodeCount % 2 === 1) safeText += '\n```';

            const withoutFences = safeText.replace(/```[\s\S]*?```/g, '');
            const inlineCodeCount = (withoutFences.match(/`/g) || []).length;
            if (inlineCodeCount % 2 === 1) safeText += '`';

            const doubleAsteriskCount = (safeText.match(/\*\*/g) || []).length;
            if (doubleAsteriskCount % 2 === 1) safeText += '**';

            const doubleUnderscoreCount = (safeText.match(/__/g) || []).length;
            if (doubleUnderscoreCount % 2 === 1) safeText += '__';

            const singleAsteriskCount = (safeText.replace(/\*\*/g, '').match(/\*/g) || []).length;
            if (singleAsteriskCount % 2 === 1) safeText += '*';

            const singleUnderscoreCount = (safeText.replace(/__/g, '').match(/_/g) || []).length;
            if (singleUnderscoreCount % 2 === 1) safeText += '_';

            return safeText;
        };

        const tokenizeStreamingMarkdown = (text = '') => {
            const tokens = String(text).match(/```[\s\S]*?```|`[^`]*`|\*\*[\s\S]+?\*\*|__[\s\S]+?__|\*[^*\n]+\*|_[^_\n]+_|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\r?\n|[^\s]+|\s+/g);
            return tokens && tokens.length ? tokens : [String(text || '')];
        };

        const renderStreamingMessage = (text = '') => {
            const stableMarkdown = stabilizeStreamingMarkdown(text);
            return typeof marked !== 'undefined'
                ? marked.parse(stableMarkdown)
                : parseMarkdown(stableMarkdown);
        };

        const nextAnimationFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
        const isPendingAttachmentProcessing = (attachment) => Boolean(attachment && attachment.processing);
        const isPendingAttachmentReady = (attachment) => Boolean(attachment && !attachment.processing && (attachment.context || attachment.dataUrl));
        const canSendWithPendingAttachment = (inputValue = '', attachment = window.__thinklyAttachmentState || null) =>
            String(inputValue || '').trim().length > 0 || isPendingAttachmentReady(attachment);

        const getLatestThinkingIndex = () => {
            for (let i = chatHistory.length - 1; i >= 0; i -= 1) {
                if (chatHistory[i]?.type === 'ai' && chatHistory[i]?.thinking) {
                    return i;
                }
            }
            return -1;
        };

        const streamAiReplyIntoHistory = async (fullText, metadata = {}) => {
            const finalText = String(fullText || '').trim();
            const thinkingIndex = getLatestThinkingIndex();

            if (thinkingIndex === -1) {
                chatHistory.push({ type: 'ai', text: finalText, ...metadata });
                renderChat();
                return;
            }

            chatHistory[thinkingIndex] = {
                type: 'ai',
                text: '',
                thinking: false,
                streaming: true,
                ...metadata
            };
            renderChat();

            const units = tokenizeStreamingMarkdown(finalText);
            const batchSize = finalText.length > 1600 ? 14 : finalText.length > 900 ? 10 : finalText.length > 360 ? 6 : 3;
            let streamedText = '';

            for (let i = 0; i < units.length; i += batchSize) {
                streamedText += units.slice(i, i + batchSize).join('');
                chatHistory[thinkingIndex].text = streamedText;
                renderChat();
                await nextAnimationFrame();
            }

            chatHistory[thinkingIndex] = {
                type: 'ai',
                text: finalText,
                thinking: false,
                ...metadata
            };
            renderChat();
        };

        const thinklyAttachmentFlights = new Map();
        const getVisibleThinklyOutput = () => expandedView?.classList.contains('visible') ? expandedChatOutput : chatOutput;
        const getVisibleThinklyComposerTrack = () => expandedView?.classList.contains('visible')
            ? document.getElementById('expandedChipTrack')
            : document.getElementById('chipTrack');
        const escapeThinklySelector = (value = '') => (window.CSS && typeof window.CSS.escape === 'function')
            ? window.CSS.escape(value)
            : String(value).replace(/["\\]/g, '\\$&');

        const captureAttachmentFlight = (attachmentId) => {
            if (!attachmentId) return;

            const composerTrack = getVisibleThinklyComposerTrack();
            const source = composerTrack?.querySelector(`.thinkly-composer-preview[data-attachment-id="${escapeThinklySelector(attachmentId)}"]`);
            if (!source) return;

            const sourceRect = source.getBoundingClientRect();
            if (!sourceRect.width || !sourceRect.height) return;

            const clone = source.cloneNode(true);
            clone.classList.add('thinkly-attachment-flight');
            clone.style.left = `${sourceRect.left}px`;
            clone.style.top = `${sourceRect.top}px`;
            clone.style.width = `${sourceRect.width}px`;
            clone.style.height = `${sourceRect.height}px`;
            clone.style.position = 'fixed';
            document.body.appendChild(clone);

            thinklyAttachmentFlights.set(attachmentId, clone);
        };

        const playAttachmentFlight = (attachmentId) => {
            if (!attachmentId) return;

            const clone = thinklyAttachmentFlights.get(attachmentId);
            const target = getVisibleThinklyOutput()?.querySelector(`[data-attachment-id="${escapeThinklySelector(attachmentId)}"]`);
            if (!clone || !target) {
                clone?.remove();
                thinklyAttachmentFlights.delete(attachmentId);
                return;
            }

            const fromRect = clone.getBoundingClientRect();
            const toRect = target.getBoundingClientRect();
            const deltaX = toRect.left - fromRect.left;
            const deltaY = toRect.top - fromRect.top;
            const scaleX = Math.max(0.7, Math.min(1.1, toRect.width / fromRect.width));
            const scaleY = Math.max(0.7, Math.min(1.1, toRect.height / fromRect.height));

            target.style.opacity = '0';
            target.style.transform = 'scale(0.96)';

            const cleanupFlight = () => {
                clone.remove();
                thinklyAttachmentFlights.delete(attachmentId);
                target.style.opacity = '';
                target.style.transform = '';
                target.classList.add('thinkly-attachment-arrive');
                setTimeout(() => target.classList.remove('thinkly-attachment-arrive'), 420);
            };

            if (typeof clone.animate === 'function') {
                const animation = clone.animate([
                    { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, filter: 'blur(0px)' },
                    { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(${scaleX}, ${scaleY})`, opacity: 0.16, filter: 'blur(1px)' }
                ], {
                    duration: 380,
                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    fill: 'forwards'
                });

                animation.onfinish = cleanupFlight;
            } else {
                clone.style.transition = 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease';
                requestAnimationFrame(() => {
                    clone.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(${scaleX}, ${scaleY})`;
                    clone.style.opacity = '0.16';
                });
                setTimeout(cleanupFlight, 400);
            }
        };

        const renderChat = () => {
            chatOutput.innerHTML = '';
            expandedChatOutput.innerHTML = '';

            chatHistory.forEach((msg, index) => {
                const messageEl = document.createElement('div');
                if (msg.type === 'user') {
                    messageEl.classList.add('chat-message', 'user-message');
                } else {
                    messageEl.classList.add('chat-message', 'ai-message', 'ai-message-content');
                }

                if (msg.thinking) {
                    messageEl.innerHTML = `<span class="thinking-shine">${msg.text}</span>`;
                } else {
                    if (msg.type === 'user') {
                        const userMessageMarkup = window.__thinklyMessageRenderer?.buildUserMessageMarkup
                            ? window.__thinklyMessageRenderer.buildUserMessageMarkup(msg)
                            : escapeThinklyHtml(msg.text || '').replace(/\n/g, '<br>');
                        messageEl.innerHTML = userMessageMarkup;
                    } else if (msg.streaming) {
                        messageEl.innerHTML = renderStreamingMessage(msg.text);
                    } else {
                        const htmlContent = typeof marked !== 'undefined'
                            ? marked.parse(msg.text)
                            : parseMarkdown(msg.text);
                        messageEl.innerHTML = htmlContent;
                    }

                    // Add action icons below AI messages (but not for images)
                    const isImageMessage = typeof msg.text === 'string' && msg.text.includes('image-gen-card');
                    if (msg.type === 'ai' && !isImageMessage && !msg.streaming) {
                        const actionsDiv = document.createElement('div');
                        actionsDiv.className = 'flex gap-2 mt-2 opacity-90';
                        actionsDiv.innerHTML = `
                            <button onclick="copyMessage(${index})" class="p-1 hover:bg-gray-200 rounded" title="Copy">
                                <i data-lucide="copy" width="16" height="16"></i>
                            </button>
                            <button onclick="retryMessage(${index})" class="p-1 hover:bg-gray-200 rounded" title="Retry">
                                <i data-lucide="refresh-cw" width="16" height="16"></i>
                            </button>
                            <button onclick="shareMessage(${index})" class="p-1 hover:bg-gray-200 rounded" title="Share">
                                <i data-lucide="share-2" width="16" height="16"></i>
                            </button>
                            <button onclick="speakMessage(${index}, this)" class="p-1 hover:bg-gray-200 rounded" title="Speak">
                                <i id="ttsIcon-${index}" data-lucide="volume-2" width="16" height="16"></i>
                            </button>
                        `;
                        messageEl.appendChild(actionsDiv);
                    }
                }

                chatOutput.appendChild(messageEl.cloneNode(true));
                expandedChatOutput.appendChild(messageEl.cloneNode(true));
            });

            // MAGIC FIX: Force Image Visibility
            const fixImages = (container) => {
                container.querySelectorAll('.image-gen-card').forEach(card => {
                    const img = card.querySelector('img');
                    const shine = card.querySelector('.animate-shine-intense');
                    const downloadBtn = card.querySelector('.download-btn');

                    if (img) {
                        const reveal = () => {
                            img.style.opacity = '1';
                            if (shine) shine.style.display = 'none';
                            if (downloadBtn) downloadBtn.style.display = 'flex';
                        };

                        if (img.complete) {
                            reveal();
                        } else {
                            img.onload = reveal;
                            img.onerror = () => {
                                if (shine) shine.style.display = 'none';
                                card.innerHTML = '<div class="p-4 text-red-500 text-xs text-center">Server busy, image not loaded</div>';
                            };
                        }
                    }

                    // Re-attach lightbox click
                    const onclickAttr = card.getAttribute('onclick');
                    if (onclickAttr) {
                        card.onclick = (e) => {
                            if (!e.target.closest('.download-btn')) {
                                const urlMatch = onclickAttr.match(/openImageLightbox\('([^']+)'\)/);
                                if (urlMatch) window.openImageLightbox(urlMatch[1]);
                            }
                        };
                        card.removeAttribute('onclick');
                    }
                });
            };

            fixImages(chatOutput);
            fixImages(expandedChatOutput);

            // Fallback sync: if expanded output somehow stays empty, mirror main chat DOM
            if (expandedChatOutput && chatOutput && expandedChatOutput.childElementCount === 0 && chatOutput.childElementCount > 0) {
                expandedChatOutput.innerHTML = chatOutput.innerHTML;
            }

            // Refresh lucide icons
            if (typeof lucide !== 'undefined') lucide.createIcons();

            setTimeout(() => {
                chatOutput.scrollTop = chatOutput.scrollHeight;
                expandedChatOutput.scrollTop = expandedChatOutput.scrollHeight;
            }, 0);
        };

        thinklyAiHero.renderChat = renderChat;
        const handleSend = async (inputElement, buttonElement, isPillClick = false, pillText = '') => {
            const attachmentRuntime = window.__thinklyAttachmentRuntime || null;
            const activeAttachment = attachmentRuntime?.getPendingAttachment?.() || null;
            const targetInput = isPillClick ? (inputElement || expandedSearchInput || searchInput) : inputElement;
            const typedText = isPillClick ? pillText.trim() : (targetInput?.value || '').trim();
            const canSendAttachmentOnly = isPendingAttachmentReady(activeAttachment);
            const normalizedText = typedText || (canSendAttachmentOnly ? activeAttachment.defaultPrompt : '');
            const pillKey = isPillClick
                ? (targetInput?.dataset?.key || getPillKey(pillText))
                : null;
            const pillResponse = isPillClick ? resolvePillResponse(pillKey, pillText || normalizedText) : null;

            if (!typedText && isPendingAttachmentProcessing(activeAttachment)) {
                showThinklyToast('Processing attachment...', true);
                return;
            }

            if (normalizedText === '') {
                console.log('❌ Empty message, not sending');
                return;
            }

            console.log('✅ Sending message:', normalizedText);

            // Hide all suggestion pills instantly when a message is sent
            document.querySelectorAll('.ai-response-pills').forEach(el => el.style.display = 'none');

            // CRITICAL: Ensure we're working with current chat only
            if (!currentChatId || currentChatId === 'temp-new') {
                // Create fresh chat ID if needed
                currentChatId = Date.now();
                chatHistory = [];
            }

            if (!mainContainer.classList.contains('is-chatting')) {
                mainContainer.classList.add('is-chatting');
                mainContainer.classList.remove('UAbVe');
            }

            const wh = document.getElementById('thinklyWelcomeHero');
            if (wh) wh.style.display = 'none';

            const userMessage = normalizedText;
            const requestAttachment = activeAttachment ? { ...activeAttachment, previewObjectUrl: '' } : null;
            const attachmentPreview = requestAttachment?.fileName ? {
                id: requestAttachment.id,
                fileName: requestAttachment.fileName,
                originalFileName: requestAttachment.originalFileName,
                previewType: requestAttachment.previewType,
                previewUrl: requestAttachment.previewUrl,
                mimeType: requestAttachment.mimeType,
                fileKind: requestAttachment.fileKind,
                sizeBytes: requestAttachment.sizeBytes,
                sizeLabel: requestAttachment.sizeLabel
            } : null;
            const userVisibleMessage = attachmentRuntime?.getUserFacingMessage?.(typedText, requestAttachment) || typedText || userMessage;
            const imageGenerationSelected = Boolean(window.expandedImageGenerationMode || requestAttachment?.name === 'Generate Image');

            if (attachmentPreview?.id) {
                captureAttachmentFlight(attachmentPreview.id);
            }

            chatHistory.push({
                type: 'user',
                text: userVisibleMessage,
                attachment: attachmentPreview,
                autoGeneratedText: Boolean(attachmentPreview && !typedText),
                excludeFromAiContext: Boolean(pillResponse),
                preloadedChipMessage: Boolean(pillResponse),
                pillKey: pillKey || null
            });
            chatHistory.push({ type: 'ai', text: 'Thinking...', thinking: true });
            renderChat();

            if (attachmentPreview?.id) {
                requestAnimationFrame(() => playAttachmentFlight(attachmentPreview.id));
            }

            attachmentRuntime?.clearAfterSend?.();
            if (isPillClick && targetInput?.dataset?.key) {
                delete targetInput.dataset.key;
            }

            if (!isPillClick && targetInput) {
                targetInput.value = '';
                autoResizeTextarea(targetInput);
            }
            toggleSendButtons();

            // Close the mobile keyboard immediately after a send. Re-focusing here causes Android viewport drift.
            if (!isPillClick && targetInput) {
                if (typeof window.__thinklyCloseKeyboardAfterSend === 'function') {
                    window.__thinklyCloseKeyboardAfterSend(targetInput);
                } else if (document.activeElement === targetInput) {
                    targetInput.blur();
                }
            }

            const iconContainer = buttonElement?.querySelector('.wilSz');
            if (iconContainer) {
                iconContainer.classList.add('animate-takeoff');
                setTimeout(() => iconContainer.classList.remove('animate-takeoff'), 500);
            }

            // Check for expanded image generation mode
            if (imageGenerationSelected) {
                console.log('📸 Image generation mode active');

                // Close the chip UI
                if (window.closeImageChip) {
                    window.closeImageChip();
                }

                // Get settings with defaults
                const settings = window.imgGenSettings || { style: 'Realistic', ratio: '1:1', count: 1 };
                console.log('📸 Generating', settings.count, 'image(s) with settings:', settings);

                chatHistory.pop(); // Remove "Thinking..."

                // Add status message
                chatHistory.push({
                    type: 'ai',
                    text: `<span class="thinking-shine">Generating ${settings.count} ${settings.style} image(s)...</span>`,
                    thinking: true
                });
                renderChat();

                // --- GOOGLE IMAGEN 4 GENERATION with Smart Rate-Limit Manager ---
                const RETRY_WAIT = 20; // seconds to wait on 429
                const MAX_RETRIES = 3;

                const callImagenAPI = async () => {
                    return fetch('/.netlify/functions/generate-image', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            prompt: userMessage,
                            style: settings.style,
                            ratio: settings.ratio,
                            count: settings.count
                        })
                    });
                };

                let apiImages = null;
                let thinkIdx = chatHistory.findIndex(m => m.thinking);

                for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
                    const apiRes = await callImagenAPI();

                    if (apiRes.status === 429) {
                        if (attempt === MAX_RETRIES - 1) {
                            chatHistory.pop();
                            chatHistory.push({ type: 'ai', text: '❌ Rate limit exceeded. Please wait a minute and try again!' });
                            renderChat();
                            window.expandedImageGenerationMode = false;
                            return;
                        }
                        // Show countdown timer in chat
                        for (let s = RETRY_WAIT; s > 0; s--) {
                            thinkIdx = chatHistory.findIndex(m => m.thinking);
                            if (thinkIdx >= 0) {
                                chatHistory[thinkIdx].text = `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><span style="color:#f59e0b;font-weight:600;">Rate limit! Auto-retry in ${s}s...</span></div>`;
                                renderChat();
                            }
                            await new Promise(r => setTimeout(r, 1000));
                        }
                        // Reset thinking indicator before retry
                        thinkIdx = chatHistory.findIndex(m => m.thinking);
                        if (thinkIdx >= 0) {
                            chatHistory[thinkIdx].text = `<span class="thinking-shine">Retrying image generation... (attempt ${attempt + 2}/${MAX_RETRIES})</span>`;
                            renderChat();
                        }
                        continue;
                    }

                    if (!apiRes.ok) {
                        const errData = await apiRes.json().catch(() => ({}));
                        chatHistory.pop();
                        chatHistory.push({ type: 'ai', text: `❌ Image generation failed: ${errData.error || 'Unknown error'}` });
                        renderChat();
                        window.expandedImageGenerationMode = false;
                        return;
                    }

                    const apiData = await apiRes.json();
                    // Handle both Google base64 and Pollinations URL fallback
                    if (apiData.images && apiData.images.length > 0) {
                        apiImages = apiData.images; // Google: { base64, mimeType }
                    } else if (apiData.pollinationsImages && apiData.pollinationsImages.length > 0) {
                        apiImages = apiData.pollinationsImages; // Pollinations: { url }
                    }
                    break; // Success!
                }

                if (!apiImages || apiImages.length === 0) {
                    chatHistory.pop();
                    chatHistory.push({ type: 'ai', text: '❌ Image generate nahi hua. Thoda wait karo aur dobara try karo!' });
                    renderChat();
                    window.expandedImageGenerationMode = false;
                    return;
                }

                // Remove "Generating..." message
                chatHistory.pop();

                // Aspect ratio style
                let aspectStyle = 'aspect-ratio: 1/1;';
                if (settings.ratio === '16:9') aspectStyle = 'aspect-ratio: 16/9;';
                else if (settings.ratio === '9:16') aspectStyle = 'aspect-ratio: 9/16;';

                // Display Images & Save to Firebase
                apiImages.forEach(img => {
                    // img.base64 = Google Imagen, img.url = Pollinations fallback
                    const url = img.base64 ? `data:${img.mimeType || 'image/png'};base64,${img.base64}` : img.url;
                    const uniqueId = Date.now() + Math.random();

                    const imgHTML = `<div class="image-gen-card" style="${aspectStyle} display: block; min-height: 250px;"><div class="animate-shine-intense" id="loader-${uniqueId}"></div><img src="${url}" data-url="${url}" data-id="${uniqueId}" alt="AI Image" style="opacity:0;"><button class="download-btn" data-url="${url}" data-id="${uniqueId}" style="display: none;"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button></div>`;

                    chatHistory.push({ type: 'ai', text: imgHTML });
                    // Note: chat history is persisted in localStorage (no Firestore 'chats' write needed)
                });

                renderChat();

                // Reset mode
                window.expandedImageGenerationMode = false;
                return;
            }

            // Check for image generation request (text command fallback)
            if (userMessage.toLowerCase().includes('generate image') || userMessage.toLowerCase().includes('create image')) {
                const imagePrompt = userMessage.replace(/generate image|create image/gi, '').trim();

                // Update thinking message
                const qThinkIdx = chatHistory.findIndex(m => m.thinking);
                if (qThinkIdx >= 0) chatHistory[qThinkIdx].text = '<span class="thinking-shine">Generating image with Thinkly AI... 🎨</span>';
                renderChat();

                const quickGenWithRetry = async (retryLeft = 2) => {
                    const r = await fetch('/.netlify/functions/generate-image', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ prompt: imagePrompt, style: 'Realistic', ratio: '1:1', count: 1 })
                    });
                    if (r.status === 429 && retryLeft > 0) {
                        for (let s = 20; s > 0; s--) {
                            const ti = chatHistory.findIndex(m => m.thinking);
                            if (ti >= 0) { chatHistory[ti].text = `<span style="color:#f59e0b;font-weight:600;">⏳ Rate limit! Retry in ${s}s...</span>`; renderChat(); }
                            await new Promise(res => setTimeout(res, 1000));
                        }
                        return quickGenWithRetry(retryLeft - 1);
                    }
                    return r;
                };

                try {
                    const imgRes = await quickGenWithRetry();
                    if (!imgRes.ok) throw new Error('Generation failed');
                    const imgData = await imgRes.json();
                    // Support Google base64 OR Pollinations URL fallback
                    const imgInfo = imgData.images?.[0] || imgData.pollinationsImages?.[0];
                    const imageUrl = imgInfo
                        ? (imgInfo.base64 ? `data:${imgInfo.mimeType || 'image/png'};base64,${imgInfo.base64}` : imgInfo.url)
                        : null;

                    chatHistory.pop(); // Remove "Thinking..."
                    if (imageUrl) {
                        chatHistory.push({
                            type: 'ai',
                            text: `<div class="mt-2 relative group"><img src="${imageUrl}" class="w-full h-auto rounded-2xl shadow-lg cursor-pointer" onclick="openImageLightbox('${imageUrl}')" alt="Generated: ${imagePrompt}"><button onclick="event.stopPropagation(); window.downloadGeneratedImage(this, '${imageUrl}')" class="download-btn"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button></div>`
                        });
                    } else {
                        chatHistory.push({ type: 'ai', text: '❌ Image generate nahi hua. Please try again.' });
                    }
                } catch (imgErr) {
                    chatHistory.pop();
                    chatHistory.push({ type: 'ai', text: '❌ Image nahi bana. Check karo aur dobara try karo.' });
                }
                renderChat();
                return;
            }

            // Check for predefined responses
            if (pillResponse) {
                await streamAiReplyIntoHistory(pillResponse, {
                    excludeFromAiContext: true,
                    preloadedChipMessage: true,
                    pillKey: pillKey || null
                });
                // speakText(response); // Disabled: Only speak when speaker icon is clicked
                return;
            }

            // Fetch AI response using Pollinations API
            try {
                const preparedRequest = requestAttachment && attachmentRuntime?.buildRequestPayload
                    ? await attachmentRuntime.buildRequestPayload(userMessage, requestAttachment)
                    : {
                        prompt: userMessage,
                        options: {
                            model: window.THINKLY_DEFAULT_TEXT_MODEL
                        }
                    };

                let aiResponse = await fetchAIResponse(preparedRequest.prompt, {
                    model: preparedRequest?.options?.model || window.THINKLY_DEFAULT_TEXT_MODEL,
                    messages: preparedRequest?.options?.messages || null,
                    maxWords: preparedRequest?.options?.maxWords || 60,
                    skipCompression: Boolean(preparedRequest?.options?.skipCompression)
                });

                // FINAL: Remove all Pollinations ads completely
                let cleanText = aiResponse;

                // Remove Pollinations Support Ads
                cleanText = cleanText.replace(/Support Pollinations\.AI:[\s\S]*?accessible for everyone\./gi, '');
                cleanText = cleanText.replace(/🌸\s*Ad\s*🌸[\s\S]*?accessible for everyone\./gi, '');
                cleanText = cleanText.replace(/Powered by Pollinations\.AI[\s\S]*?accessible for everyone\./gi, '');
                cleanText = cleanText.replace(/\[Support our mission\]\(https:\/\/pollinations\.ai\/redirect\/kofi\)/gi, '');
                cleanText = cleanText.replace(/---\s*🌸\s*Ad\s*🌸\s*---/gi, '');
                cleanText = cleanText.replace(/---\s*$/gm, '');

                // Clean extra blank lines created after removing ads
                cleanText = cleanText.replace(/\n\s*\n\s*\n+/g, '\n\n').trim();

                await streamAiReplyIntoHistory(cleanText);

                // Speak the response - Disabled: Only speak when speaker icon is clicked
                // speakText(aiResponse);
            } catch (error) {
                console.error('AI Error:', error);
                chatHistory.pop();
                chatHistory.push({ type: 'ai', text: 'Sorry, I encountered an error. Please try again.' });
                renderChat();
            }
        };

        // Expose primary send handler globally so late overrides and other listeners call the same function
        window.handleSend = handleSend;

        const autoResizeTextarea = (element) => {
            element.style.height = 'auto';
            element.style.height = element.scrollHeight + 'px';
        };

        const toggleSendButtons = () => {
            const attachmentState = window.__thinklyAttachmentState || null;
            const isProcessing = isPendingAttachmentProcessing(attachmentState);
            const isMainActive = canSendWithPendingAttachment(searchInput.value, attachmentState);
            const isExpandedActive = canSendWithPendingAttachment(expandedSearchInput.value, attachmentState);

            sendButton.classList.toggle('disabled', !isMainActive);
            expandedSendButton.classList.toggle('disabled', !isExpandedActive);
            sendButton.disabled = !isMainActive;
            expandedSendButton.disabled = !isExpandedActive;
            sendButton.closest('.thinkly-send-btn-wrap')?.classList.toggle('active', isMainActive);
            expandedSendButton.closest('.thinkly-send-btn-wrap')?.classList.toggle('active', isExpandedActive);
            sendButton.closest('.thinkly-send-btn-wrap')?.classList.toggle('processing', isProcessing);
            expandedSendButton.closest('.thinkly-send-btn-wrap')?.classList.toggle('processing', isProcessing);
        };

        const handleInput = (e) => {
            const wrapper = e.target.parentElement;
            if (e.target.value.trim() !== '') {
                wrapper.classList.add('has-content');
            } else {
                wrapper.classList.remove('has-content');
            }
            toggleSendButtons();
            autoResizeTextarea(e.target);
        }

        // Event Listeners for main view
        searchBarWrapper.addEventListener('click', expandSearchBar);
        searchInput.addEventListener('input', handleInput);

        // Enter to send (Shift+Enter = new line)
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(searchInput, sendButton);
            }
        });

        // ENHANCED: Prevent blur and maintain keyboard open
        sendButton.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
        sendButton.addEventListener('touchstart', (e) => {
            e.stopPropagation();
        }, { passive: true });
        sendButton.addEventListener('touchend', (e) => {
            e.preventDefault();
            e.stopPropagation();
            handleSend(searchInput, sendButton);
        }, { passive: false });
        sendButton.addEventListener('click', (e) => {
            e.preventDefault();
            handleSend(searchInput, sendButton);
        });

        // Event Listeners for expanded view
        expandedSearchInput.addEventListener('input', () => {
            toggleSendButtons();
            autoResizeTextarea(expandedSearchInput);
        });

        // Enter to send for expanded view (Shift+Enter = new line)
        expandedSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const expandedPills = document.getElementById('expandedQuickPills');
                if (expandedPills) expandedPills.style.display = 'none';
                handleSend(expandedSearchInput, expandedSendButton);
            }
        });

        // ENHANCED: Prevent blur and maintain keyboard open for expanded view
        expandedSendButton.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
        expandedSendButton.addEventListener('touchstart', (e) => {
            e.stopPropagation();
        }, { passive: true });
        expandedSendButton.addEventListener('touchend', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const expandedPills = document.getElementById('expandedQuickPills');
            if (expandedPills) {
                expandedPills.style.display = 'none';
            }
            handleSend(expandedSearchInput, expandedSendButton);
        }, { passive: false });
        expandedSendButton.addEventListener('click', (e) => {
            e.preventDefault();

            // Hide expanded pills when sending
            const expandedPills = document.getElementById('expandedQuickPills');
            if (expandedPills) {
                expandedPills.style.display = 'none';
            }

            handleSend(expandedSearchInput, expandedSendButton);
        });

        // Auto-scroll to latest message when input is focused (mobile keyboard fix)
        expandedSearchInput.addEventListener('focus', () => {
            setTimeout(() => {
                const chatOutput = document.getElementById('expandedChatOutput');
                if (chatOutput) {
                    chatOutput.scrollTo({
                        top: chatOutput.scrollHeight,
                        behavior: 'smooth'
                    });
                }
            }, 300); // Delay to let keyboard animation complete
        });

        // Sync inputs
        searchInput.addEventListener('input', () => {
            expandedSearchInput.value = searchInput.value;
            autoResizeTextarea(expandedSearchInput);
        });
        expandedSearchInput.addEventListener('input', () => {
            searchInput.value = expandedSearchInput.value;
            autoResizeTextarea(searchInput);
        });

        // EMO Expression Changes
        const sendLeftEye = document.getElementById('sendLeftEye');
        const sendRightEye = document.getElementById('sendRightEye');
        const expandedSendLeftEye = document.getElementById('expandedSendLeftEye');
        const expandedSendRightEye = document.getElementById('expandedSendRightEye');

        const emoExpressions = {
            normal: { left: 'M20 22 C30 32, 37 32, 47 22', right: 'M53 22 C63 32, 70 32, 80 22' },
            happy: { left: 'M20 22 C30 32, 37 32, 47 22', right: 'M53 22 C63 32, 70 32, 80 22' },
            thinking: { left: 'M20 25 C27 18, 40 25, 47 18', right: 'M53 18 C60 25, 73 18, 80 25' },
            excited: { left: 'M20 20 C30 35, 37 35, 47 20', right: 'M53 20 C63 35, 70 35, 80 20' }
        };

        function changeEmoExpression(expression, leftEye, rightEye) {
            const paths = emoExpressions[expression];
            if (leftEye && rightEye && paths) {
                const leftPath = leftEye.querySelector('path');
                const rightPath = rightEye.querySelector('path');
                if (leftPath) {
                    leftPath.setAttribute('d', paths.left);
                }
                if (rightPath) {
                    rightPath.setAttribute('d', paths.right);
                }
            }
        }

        let typingTimeout;
        function handleEmoTyping(value) {
            clearTimeout(typingTimeout);
            if (value.length > 0) {
                changeEmoExpression('thinking', sendLeftEye, sendRightEye);
                changeEmoExpression('thinking', expandedSendLeftEye, expandedSendRightEye);

                typingTimeout = setTimeout(() => {
                    changeEmoExpression('happy', sendLeftEye, sendRightEye);
                    changeEmoExpression('happy', expandedSendLeftEye, expandedSendRightEye);
                }, 800);
            } else {
                changeEmoExpression('normal', sendLeftEye, sendRightEye);
                changeEmoExpression('normal', expandedSendLeftEye, expandedSendRightEye);
            }
        }

        searchInput.addEventListener('input', (e) => {
            handleEmoTyping(e.target.value);
        });

        expandedSearchInput.addEventListener('input', (e) => {
            handleEmoTyping(e.target.value);
        });

        // Change to excited when clicking send
        const originalSendClick = sendButton.onclick;
        sendButton.addEventListener('click', () => {
            changeEmoExpression('excited', sendLeftEye, sendRightEye);
            setTimeout(() => {
                changeEmoExpression('normal', sendLeftEye, sendRightEye);
            }, 1200);
        });

        const originalExpandedSendClick = expandedSendButton.onclick;
        expandedSendButton.addEventListener('click', () => {
            changeEmoExpression('excited', expandedSendLeftEye, expandedSendRightEye);
            setTimeout(() => {
                changeEmoExpression('normal', expandedSendLeftEye, expandedSendRightEye);
            }, 1200);
        });

        // Expand/Collapse/Clear logic
        // Pills are bound once in setupPillListeners() — no duplicate binding here

        expandButton.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            console.log('Expand button clicked!'); // Debug log

            // Save scroll position for later restore (no reload)
            window.thinklyScrollPosition = window.pageYOffset || document.documentElement.scrollTop;

            // 🔥 PERFECT NO-JUMP FIX: Save current scroll position
            const scrollY = window.scrollY;
            window.thinklyScrollPosition = scrollY;

            // ✅ FIX: Use overflow:hidden instead of position:fixed to prevent keyboard jump
            document.documentElement.style.overflow = "hidden";
            document.body.style.overflow = "hidden";

            expandedView.classList.add("visible"); expandedView.style.display = "flex"; expandedView.style.pointerEvents = "auto"; expandedView.style.opacity = "1"; expandedView.style.transform = "none";
            // Inline overrides to defeat any stale inline styles
            expandedView.style.display = 'flex';



            expandedView.style.top = '0px';
            expandedView.style.height = '100dvh';
            document.getElementById('mobile-nav')?.classList.add('hidden'); // Hide mobile nav
            mainContainer.style.opacity = '0';
            mainContainer.style.pointerEvents = 'none';

            // --- NEW: Add History State for Back Button Support ---
            // यह ब्राउज़र को बताता है कि हम एक नए "पेज" पर हैं, बिना रिलोड किए
            if (!window.thinklyHistoryPushed) {
                window.history.pushState({ thinklyExpanded: true }, '', '#thinkly-expanded');
                window.thinklyHistoryPushed = true;
                console.log('📱 History state pushed: #thinkly-expanded');
            }

            // Show pills in expanded view if no chat history
            const expandedPills = document.getElementById('expandedQuickPills');
            if (expandedPills && chatHistory.length === 0) {
                expandedPills.style.display = 'flex';
            }
        });

        // Close button exactly one event
        if (closeButton) {
            const closeHandler = (e) => {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();

                console.log('🔴 Close button clicked!');

                if (window.thinklyHistoryPushed) {
                    window.thinklyHistoryPushed = false;
                    console.log('📱 Navigating back in history (thinklyHistoryPushed=true)...');
                    window.history.back();
                    return; // popstate listener handles the rest
                }

                // Fallback
                console.log('📱 No history state found, closing manually...');
                if (typeof window.closeThinklyAI === 'function') {
                    window.closeThinklyAI();
                }
            };

            // Best practice: rely on 'click' for both desktop and mobile taps.
            // 'touchend' + 'click' will fire twice on Android and cause double-backs.
            closeButton.removeEventListener('click', closeHandler);
            closeButton.addEventListener('click', closeHandler);

            // Android tap delays are solved via touch-action: manipulation.
            closeButton.style.pointerEvents = 'auto';
            closeButton.style.cursor = 'pointer';
            closeButton.style.touchAction = 'manipulation';

            console.log('✅ Close button handler attached');
        }

        clearChatButton.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();

            // Close/collapse the Thinkly AI box
            const mainContainer = document.getElementById('mainContainer');
            if (mainContainer) {
                mainContainer.classList.remove('is-chatting');
                mainContainer.classList.remove('UAbVe');
            }

            // If there's chat history, ask to clear
            if (chatHistory.length > 0) {
                if (confirm("Start a new chat? This will clear the current conversation.")) {
                    startNewChat(false);
                }
            }
        });

        document.addEventListener('click', (event) => {
            const isClickInside = searchBarWrapper.contains(event.target);
            const isExpanded = mainContainer.classList.contains('UAbVe');

            if (!isClickInside && isExpanded) {
                collapseSearchBar();
            }
        });

        // Initial check
        toggleSendButtons();

        renderAiHistory();
        // Initialize dropdown and image handling
        initializeAttachmentFeatures();
    }

    // --- NEW: Attachment Features (Dropdown, Image Generation, Chips) ---
    let selectedImages = [];
    let expandedSelectedImages = [];

    // Image generation settings for expanded view
    let expandedImageSettings = {
        style: 'Default',
        ratio: '1:1',
        count: 1
    };

    // Style enhancements for prompts
    const styleEnhancements = {
        'Default': ', high quality, highly detailed, sharp focus, 4k resolution, perfect composition, masterpiece',
        'Realistic': ', photorealistic, 8k, raw photo, hyperrealistic, intricate textures, cinematic lighting, shot on 35mm lens, depth of field, detailed skin texture, ray tracing',
        'Anime': ', anime style, studio ghibli inspired, makoto shinkai style, vibrant colors, clean lines, high quality anime art, detailed background, 4k, beautiful illustration',
        'Cartoon': ', 3d disney pixar style, digital illustration, vibrant colors, smooth shading, cute character design, soft lighting, 4k render, charming',
        'Logo': ', vector logo, minimalist, flat design, white background, simple shapes, professional vector art, high contrast, clean lines, modern design',
        '3D': ', 3d render, unreal engine 5, octane render, isometric view, ray tracing, volumetric lighting, high fidelity, 8k, clay material or plastic texture, masterpiece',
        'Cinematic': ', cinematic shot, movie scene, dramatic lighting, professional color grading, epic composition, atmospheric, wide angle, 8k, detailed shadows, film grain',
        'Aesthetic': ', aesthetic style, soft pastel colors, dreamy atmosphere, lo-fi vibes, beautiful lighting, ethereal, vaporwave elements, pleasing composition, grain',
        'Cyberpunk': ', cyberpunk style, neon lights, futuristic, night time, glowing rain, high tech, blade runner vibes, vibrant cyan and magenta colors, highly detailed scifi city',
        'Memes': ', funny internet meme style, exaggerated expression, viral meme format, crude drawing style, humorous context'
    };

    function initializeAttachmentFeatures() {
        const fileButton = document.getElementById('fileButton');
        const expandedFileButton = document.getElementById('expandedFileButton');
        const dropdown = document.getElementById('attachmentDropdown');
        const expandedDropdown = document.getElementById('expandedAttachmentDropdown');

        // Toggle dropdown for main view
        if (fileButton && dropdown) {
            fileButton.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('show');
                expandedDropdown?.classList.remove('show');
            });
        }

        // Toggle dropdown for expanded view
        if (expandedFileButton && expandedDropdown) {
            expandedFileButton.addEventListener('click', (e) => {
                e.stopPropagation();
                expandedDropdown.classList.toggle('show');
                dropdown?.classList.remove('show');
            });
        }

        // --- FIXED: Global Click Handler ---
        document.addEventListener('click', (e) => {
            // 1. Handle Attachment Dropdowns
            const dropdown = document.getElementById('attachmentDropdown');
            const expandedDropdown = document.getElementById('expandedAttachmentDropdown');

            if (dropdown && dropdown.classList.contains('show')) {
                if (!e.target.closest('.control-button') && !e.target.closest('.attachment-dropdown')) {
                    dropdown.classList.remove('show');
                }
            }

            if (expandedDropdown && expandedDropdown.classList.contains('show')) {
                if (!e.target.closest('#expandedFileButton') && !e.target.closest('.attachment-dropdown')) {
                    expandedDropdown.classList.remove('show');
                }
            }

            // 2. Handle Image Gen Settings Dropdown (The Crash Fix)
            const settingsDropdown = document.getElementById('expandedImageSettingsDropdown');
            // We search for the chip specifically inside the container to ensure we get the right one
            const container = document.getElementById('expandedImageChipsContainer');
            const imageChip = container ? container.querySelector('.image-chip-ios') : null;

            // Only run this logic if the dropdown is actually visible AND the chip exists
            if (settingsDropdown && settingsDropdown.style.display !== 'none' && imageChip) {
                // If click is NOT inside the chip AND NOT inside the dropdown, close it
                if (!imageChip.contains(e.target) && !settingsDropdown.contains(e.target)) {
                    settingsDropdown.style.display = 'none';
                }
            }

            // 3. Handle Plus Menu Dropdown
            const plusMenu = document.getElementById('plusDropdown');
            const fileBtn = document.getElementById('fileButton');
            if (plusMenu && plusMenu.classList.contains('active')) {
                if (fileBtn && !plusMenu.contains(e.target) && !fileBtn.contains(e.target)) {
                    plusMenu.classList.remove('active');
                }
            }
        });
    }

    function handleImageGeneration() {
        alert('Coming Soon');
        document.getElementById('attachmentDropdown').classList.remove('show');
        return;
        /* Original code disabled
        const prompt = window.prompt('Enter image description:');
        if (prompt && prompt.trim()) {
            addImageChip(prompt, false);
            document.getElementById('attachmentDropdown').classList.remove('show');
        }
        */
    }

    // --- ADVANCED IMAGE GENERATION LOGIC ---

    // 1. Trigger Mode: Closes menu immediately
    window.handleExpandedImageGeneration = function () {
        console.log('📸 Mode Activated');

        // Close the "+" menu immediately
        const expandedDropdown = document.getElementById('expandedAttachmentDropdown');
        if (expandedDropdown) {
            expandedDropdown.classList.remove('show');
        }

        // Set global mode flag
        window.expandedImageGenerationMode = true;

        // Show the Chip with Settings
        renderImageGenChip();
    }

    // 2. Render the Chip with Advanced Settings Modal
    // --- FIXED: Image Chip Renderer ---
    function renderImageGenChip() {
        const container = document.getElementById('expandedImageChipsContainer');
        if (!container) return;

        container.style.display = 'flex';

        // Default settings if not set
        if (!window.imgGenSettings) {
            window.imgGenSettings = { style: 'Realistic', ratio: '1:1', count: 1 };
        }

        // Note: z-index 2147483647 ensures it is above EVERYTHING
        container.innerHTML = `
            <div class="image-chip-ios" style="position: relative; z-index: 50; cursor: pointer;" onclick="window.toggleImageSettings(event)">
                <div class="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                    <span class="text-black font-medium text-xs">Image Gen</span>
                    <button onclick="window.closeImageChip(event); event.stopPropagation();" class="w-5 h-5 rounded-full hover:bg-red-100 flex items-center justify-center ml-1 transition-colors" aria-label="Close">
                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>

                <div id="expandedImageSettingsDropdown" onclick="event.stopPropagation()" 
                     style="display: none; position: absolute; bottom: 140%; left: 0; width: 280px; background: rgba(255,255,255,0.98); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-radius: 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); padding: 16px; border: 1px solid rgba(255,255,255,0.4); z-index: 2147483649;">
                    
                    <div class="flex justify-between items-center mb-4 border-b pb-2 border-gray-200">
                        <h4 class="font-bold text-sm text-gray-800">Generation Settings</h4>
                        <button onclick="window.closeImageChip(event)" class="text-red-500 text-xs font-bold hover:bg-red-50 px-2 py-1 rounded">Remove</button>
                    </div>

                    <div class="mb-4">
                        <p class="text-[10px] font-bold text-gray-400 uppercase mb-2">Art Style</p>
                        <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                            ${['Realistic', 'Anime', '3D', 'Cinematic', 'Oil Painting'].map(s =>
            `<button onclick="window.updateImgSetting('style', '${s}')" class="px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${window.imgGenSettings.style === s ? 'bg-black text-white border-black' : 'bg-white text-gray-600 border-gray-200'}">${s}</button>`
        ).join('')}
                        </div>
                    </div>

                    <div class="mb-4">
                        <p class="text-[10px] font-bold text-gray-400 uppercase mb-2">Aspect Ratio</p>
                        <div class="flex gap-2">
                            ${['1:1', '16:9', '9:16'].map(r =>
            `<button onclick="window.updateImgSetting('ratio', '${r}')" class="flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all ${window.imgGenSettings.ratio === r ? 'bg-black text-white border-black' : 'bg-white text-gray-600 border-gray-200'}">${r}</button>`
        ).join('')}
                        </div>
                    </div>

                    <div>
                        <p class="text-[10px] font-bold text-gray-400 uppercase mb-2">Quantity</p>
                        <div class="flex bg-gray-100 rounded-lg p-1">
                            ${[1, 2, 3].map(c =>
            `<button onclick="window.updateImgSetting('count', ${c})" class="flex-1 py-1 rounded-md text-xs font-bold transition-all ${window.imgGenSettings.count === c ? 'bg-white shadow text-black' : 'text-gray-400'}">${c}</button>`
        ).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Focus input
        const input = document.getElementById('expandedSearchInput');
        if (input) {
            input.placeholder = "Describe your image...";
            input.focus();
        }
    }

    // Helper to toggle the settings modal
    window.toggleImageSettings = function (e) {
        e.stopPropagation(); // Prevent closing immediately
        const dropdown = document.getElementById('expandedImageSettingsDropdown');
        if (dropdown) {
            dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
        }
    }

    // Helper to update settings and re-render without closing
    window.updateImgSetting = function (key, value) {
        window.imgGenSettings[key] = value;
        renderImageGenChip(); // Re-render to update active states
        // Keep dropdown open
        setTimeout(() => {
            const dropdown = document.getElementById('expandedImageSettingsDropdown');
            if (dropdown) dropdown.style.display = 'block';
        }, 0);
    }

    // Helper to close the chip entirely
    window.closeImageChip = function (e) {
        if (e) e.stopPropagation();
        window.expandedImageGenerationMode = false;
        const container = document.getElementById('expandedImageChipsContainer');
        if (container) container.style.display = 'none';
        const input = document.getElementById('expandedSearchInput');
        if (input) input.placeholder = "Ask anything...";
    }


    function handleFileUpload() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                addImageChip(file.name, false);
            }
        };
        input.click();
        document.getElementById('attachmentDropdown').classList.remove('show');
    }

    window.handleExpandedFileUpload = function () {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                addImageChip(file.name, true);
            }
        };
        input.click();
        document.getElementById('expandedAttachmentDropdown').classList.remove('show');
    }

    function addImageChip(imageName, isExpanded) {
        const containerId = isExpanded ? 'expandedImageChipsContainer' : 'imageChipsContainer';
        const container = document.getElementById(containerId);
        const imageArray = isExpanded ? expandedSelectedImages : selectedImages;

        if (!container) return;

        // Add to array
        imageArray.push(imageName);

        // Create chip element
        const chip = document.createElement('div');
        chip.className = 'image-chip';
        chip.innerHTML = `
            <i data-lucide="image" width="14" height="14"></i>
            <span style="max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${imageName}</span>
            <div class="close-chip" onclick="removeImageChip('${imageName}', ${isExpanded})">
                <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-linecap="round"/>
                </svg>
            </div>
        `;

        container.appendChild(chip);
        container.style.display = 'flex';

        // Re-initialize lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    function removeImageChip(imageName, isExpanded) {
        const containerId = isExpanded ? 'expandedImageChipsContainer' : 'imageChipsContainer';
        const container = document.getElementById(containerId);
        const imageArray = isExpanded ? expandedSelectedImages : selectedImages;

        if (!container) return;

        // Remove from array
        const index = imageArray.indexOf(imageName);
        if (index > -1) {
            imageArray.splice(index, 1);
        }

        // Remove chip element
        const chips = container.querySelectorAll('.image-chip');
        chips.forEach(chip => {
            if (chip.textContent.includes(imageName)) {
                chip.remove();
            }
        });

        // Hide container if empty
        if (imageArray.length === 0) {
            container.style.display = 'none';
        }
    }

    // --- NEW: Thinkly AI Sidebar "About" button logic ---
    function initializeThinklySidebar() {
        const menuButton = document.getElementById('thinklyMenuButton');
        const sidebar = document.getElementById('thinklySidebar');
        const overlay = document.getElementById('thinklySidebarOverlay');
        const closeButton = document.getElementById('closeThinklySidebarBtn');
        const aboutButton = document.getElementById('thinklyAboutBtn');

        console.log('🔧 Initializing Thinkly Sidebar...');
        console.log('Menu Button:', menuButton);
        console.log('Sidebar:', sidebar);
        console.log('Overlay:', overlay);
        console.log('Close Button:', closeButton);
        console.log('About Button:', aboutButton);

        const toggleSidebar = (forceClose = false) => {
            console.log('🔄 Toggle Sidebar called, forceClose:', forceClose);
            if (forceClose) {
                sidebar.classList.add('-translate-x-full');
                overlay.classList.remove('visible');
            } else {
                sidebar.classList.toggle('-translate-x-full');
                overlay.classList.toggle('visible');

                // Load sidebar settings when opening
                if (!sidebar.classList.contains('-translate-x-full')) {
                    loadSidebarSettings();
                }
            }
        };

        if (menuButton && sidebar && overlay && closeButton && aboutButton) {
            menuButton.addEventListener('click', () => {
                console.log('🍔 Menu button clicked!');
                toggleSidebar();
            });
            closeButton.addEventListener('click', () => {
                console.log('❌ Sidebar close button clicked!');
                toggleSidebar();
            });
            overlay.addEventListener('click', () => {
                console.log('🌫️ Overlay clicked!');
                toggleSidebar();
            });

            aboutButton.addEventListener('click', () => {
                console.log('ℹ️ About button clicked!');
                toggleSidebar(true); // Force close the sidebar
                // Trigger the AI chat flow
                const initialMessage = `Hello! I'm Thinkly, your AI assistant for NEXBOOK. How can I help you today? <div class="ai-response-pills"><button class="ai-pill" data-key="what-is-nexbook">What is NEXBOOK?</button><button class="ai-pill" data-key="how-to-buy">How to buy a book?</button><button class="ai-pill" data-key="how-to-sell">How to sell a book?</button><button class="ai-pill" data-key="is-it-safe">Is it safe?</button></div>`;
                addAiMessage(initialMessage);
            });

            console.log('✅ Thinkly Sidebar handlers attached successfully!');
        } else {
            console.error('❌ Thinkly Sidebar initialization failed - missing elements');
        }
    }

    // --- NEW: Event delegation for AI pills ---
    function setupPillListeners() {
        const chatContainers = [document.getElementById('chatOutput'), document.getElementById('expandedChatOutput')];
        chatContainers.forEach(container => {
            if (container) {
                container.addEventListener('click', (e) => {
                    if (e.target.classList.contains('ai-pill')) {
                        const pillText = e.target.textContent || '';
                        const targetInput = document.getElementById('expandedSearchInput') || document.getElementById('searchInput');
                        const targetButton = document.getElementById('expandedSendButton') || document.getElementById('sendBtn');

                        const pillKey = e.target.dataset.key || null;
                        if (targetInput && pillKey) {
                            targetInput.dataset.key = pillKey;
                        }

                        const welcomeHero = document.getElementById('thinklyWelcomeHero');
                        if (welcomeHero) welcomeHero.style.display = 'none';

                        if (typeof window.handleSend === 'function') {
                            window.handleSend(targetInput, targetButton, true, pillText);
                        }
                    }
                });
            }
        });

        // Category cards + welcome pills click handler
        document.querySelectorAll('.taw__cat[data-pill], .ai-pill').forEach(pill => {
            if (pill._pillBound) return;
            pill._pillBound = true;
            pill.addEventListener('click', (e) => {
                e.stopPropagation();
                const pillText = pill.getAttribute('data-pill') || pill.textContent.trim();
                const targetInput = document.getElementById('expandedSearchInput') || document.getElementById('searchInput');
                const targetButton = document.getElementById('expandedSendButton') || document.getElementById('sendBtn');

                const welcomeHero = document.getElementById('thinklyWelcomeHero');
                if (welcomeHero) welcomeHero.style.display = 'none';
                const mc = document.getElementById('mainContainer');
                if (mc && !mc.classList.contains('is-chatting')) {
                    mc.classList.add('is-chatting');
                    mc.classList.remove('UAbVe');
                }

                const expandedPills = document.getElementById('expandedQuickPills');
                if (expandedPills) expandedPills.style.display = 'none';

                if (targetInput) targetInput.value = pillText;
                if (typeof window.handleSend === 'function') {
                    window.handleSend(targetInput, targetButton, true, pillText);
                }
            });
        });
    }

    // Buy button - instant navigation, no loader
    // Removed loader delay for faster navigation

    initializeThinklySidebar();

    // Initialize Thinkly AI chat on page load
    if (thinklyAiHero) {
        console.log('🚀 Starting Thinkly AI Chat initialization...');
        initializeThinklyAiChat();
        console.log('✅ Thinkly AI Chat initialization complete');
    } else {
        console.error('❌ thinklyAiHero element not found - cannot initialize');
    }

    setupPillListeners();
    // Make AI tab scroll to the chat section
    if (aiTab) {
        aiTab.addEventListener('click', (e) => {
            e.preventDefault();
            thinklyAiHero.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    }
});
