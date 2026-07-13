
        // ═══════════════════════════════════════════════════════════════════════════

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
                btn.addEventListener('click', preventDoubleClick(function(e) {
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
            'profile-modal-nexbook'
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
                        if (modalId === 'founderMessageModal') {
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
                        history.pushState({home: true}, '', window.location.pathname);
                        return;
                    }

                    if (this.currentOpenModal) {
                        this.closeUI(this.currentOpenModal);
                        // If we went back from a main modal, ensure scroll is unlocked
                        if (!this.previousModal) {
                            history.pushState({home: true}, '', window.location.pathname);
                        }
                        event.preventDefault();
                        return;
                    }

                    if (!event.state || !event.state.home) {
                        history.pushState({home: true}, '', window.location.pathname);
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
                const DASH_CHILDREN = new Set(['myOrdersModal','myBackpackModal','editProfileModal','settingsModal','feedbackModal','joinUsModal']);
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
                    history.pushState({ modal: modalId }, '', window.location.pathname + '#view');
                }
            },

            closeUI(modalId) {
                const modal = this.modals[modalId];
                if (!modal) return;

                modal.classList.remove('is-visible');
                modal.setAttribute('aria-hidden', 'true');

                // Logic for Nested Modals
                const DASH_CHILDREN_CLOSE = new Set(['myOrdersModal','myBackpackModal','editProfileModal','settingsModal','feedbackModal','joinUsModal']);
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

        const CHATS_STORAGE_KEY = 'nexbook_thinkly_chats';
        const ACTIVE_CHAT_KEY   = 'nexbook_active_chat';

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
            catch(e) { return []; }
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
            const title    = _makeTitle(chatHistory);
            const now      = Date.now();

            if (currentChatId) {
                const idx = allChats.findIndex(c => c.id == currentChatId);
                if (idx > -1) {
                    allChats[idx].messages  = chatHistory;
                    allChats[idx].updatedAt = now;
                    if (!allChats[idx].title || allChats[idx].title === 'New Chat' || allChats[idx].title === 'New Conversation') {
                        allChats[idx].title = title;
                    }
                } else {
                    allChats.unshift({ id: currentChatId, title, messages: chatHistory,
                                       createdAt: now, updatedAt: now, pinned: false });
                }
            } else {
                currentChatId = 'chat_' + now + '_' + Math.floor(Math.random() * 99999);
                allChats.unshift({ id: currentChatId, title, messages: chatHistory,
                                   createdAt: now, updatedAt: now, pinned: false });
                localStorage.setItem(ACTIVE_CHAT_KEY, currentChatId);
            }
            _saveAllChats(allChats);
            if (window.renderThinklyHistory) window.renderThinklyHistory();
        }

        /* ── renderThinklyHistory ──────────────────────────────────── */
        window.renderThinklyHistory = function() {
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
            const groups  = { pinned: [], today: [], yesterday: [], week: [], older: [] };
            const LABELS  = { pinned: 'Pinned', today: 'Today', yesterday: 'Yesterday', week: 'Previous 7 Days', older: 'Older' };

            allChats.forEach(chat => {
                const age = now - (chat.updatedAt || chat.createdAt || chat.timestamp || 0);
                if (chat.pinned)        groups.pinned.push(chat);
                else if (age < DAY)     groups.today.push(chat);
                else if (age < 2*DAY)   groups.yesterday.push(chat);
                else if (age < 7*DAY)   groups.week.push(chat);
                else                    groups.older.push(chat);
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
                        isActive ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-gray-100 text-gray-700'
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
        window.loadChatFromHistory = function(chatId) {
            const allChats = _getAllChats();
            const chat = allChats.find(c => c.id == chatId);
            if (!chat) return;

            // Save current before switching
            if (chatHistory.length > 0 && currentChatId != chatId) saveChatHistory();

            chatHistory   = chat.messages || [];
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
        window.deleteSingleChat = function(chatId) {
            const allChats = _getAllChats().filter(c => c.id != chatId);
            _saveAllChats(allChats);
            if (currentChatId == chatId) window.startNewChat();
            else window.renderThinklyHistory();
        };

        /* ── deleteAllChats ────────────────────────────────────────── */
        window.deleteAllChats = function() {
            if (!confirm('Delete all chat history? This cannot be undone.')) return;
            localStorage.removeItem(CHATS_STORAGE_KEY);
            localStorage.removeItem(ACTIVE_CHAT_KEY);
            chatHistory   = [];
            currentChatId = null;
            window.startNewChat();
            window.renderThinklyHistory();
        };

        /* ── startNewChat ──────────────────────────────────────────── */
        window.startNewChat = function() {
            // Save current if it has messages
            if (chatHistory.length > 0) saveChatHistory();

            // Reset state — generate new id for isolation
            chatHistory   = [];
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
            value: function(...items) {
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
            startNewChat:          window.startNewChat,
            deleteAllChats:        window.deleteAllChats,
            renderThinklyHistory:  window.renderThinklyHistory,
            loadChatFromHistory:   window.loadChatFromHistory,
            deleteSingleChat:      window.deleteSingleChat,
            getChatHistory:        function() { return chatHistory; },
            saveChatHistory:       saveChatHistory
        };

        // --- NEW: Auth View Logic (Moved from module script) ---
        const authViewContainer = document.getElementById('auth-view-container');

        function renderAuthView(view = 'login') {
            if (view === 'login') {
                authViewContainer.innerHTML = `
                    <form id="authForm" class="space-y-4">
                        <input type="email" name="email" required placeholder="Email Address" class="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                        <input type="password" name="password" required placeholder="Password" class="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                        <button type="submit" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Login</button>
                        <p class="text-center text-sm text-gray-600">Don't have an account? <button type="button" id="showRegister" class="font-semibold text-black hover:underline">Register here</button></p>
                        <div class="relative flex py-2 items-center"><div class="flex-grow border-t border-gray-300"></div><span class="flex-shrink mx-4 text-gray-500 text-sm">OR</span><div class="flex-grow border-t border-gray-300"></div></div>
                        <button type="button" id="googleSignInBtn" class="w-full h-12 text-lg bg-white border border-gray-300 text-gray-700 rounded-lg font-semibold flex items-center justify-center button-animation hover:bg-gray-50">
                            <img src="images/imgi_21_200px-Google__G__logo.svg%20(1).png" class="h-6 w-6 mr-3 object-contain" alt="Google logo"> Sign in with Google
                        </button>
                        <p class="text-center text-xs text-gray-500 mt-4">By continuing, you agree to our <a href="terms-and-conditions.html" target="_blank" class="text-black hover:underline font-semibold">Terms & Conditions</a> and <a href="privacy-policy.html" target="_blank" class="text-black hover:underline font-semibold">Privacy Policy</a></p>
                    </form>
                `;
                document.getElementById('showRegister').onclick = () => renderAuthView('register');
                // Attach Google sign-in listener
                document.getElementById('googleSignInBtn').addEventListener('click', () => window.handleGoogleSignIn());
            } else {
                authViewContainer.innerHTML = `
                    <form id="authForm" class="space-y-4">
                        <input type="email" name="email" required placeholder="Email Address" class="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                        <input type="password" name="password" required placeholder="Password (min. 6 characters)" class="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                        <button type="submit" class="w-full h-12 text-lg bg-green-500 text-white rounded-lg font-semibold button-animation">Register</button>
                        <div class="relative flex py-2 items-center"><div class="flex-grow border-t border-gray-300"></div><span class="flex-shrink mx-4 text-gray-500 text-sm">OR</span><div class="flex-grow border-t border-gray-300"></div></div>
                        <button type="button" id="googleSignInBtn" class="w-full h-12 text-lg bg-white border border-gray-300 text-gray-700 rounded-lg font-semibold flex items-center justify-center button-animation hover:bg-gray-50">
                            <img src="images/imgi_21_200px-Google__G__logo.svg%20(1).png" class="h-6 w-6 mr-3 object-contain" alt="Google logo"> Sign up with Google
                        </button>
                        <p class="text-center text-xs text-gray-500 mt-4">By continuing, you agree to our <a href="terms-and-conditions.html" target="_blank" class="text-black hover:underline font-semibold">Terms & Conditions</a> and <a href="privacy-policy.html" target="_blank" class="text-black hover:underline font-semibold">Privacy Policy</a></p>
                        <p class="text-center text-sm text-gray-600 mt-2">Already have an account? <button type="button" id="showLogin" class="font-semibold text-black hover:underline">Login here</button></p>
                    </form>
                `;
                document.getElementById('showLogin').onclick = () => renderAuthView('login');
                // Attach Google sign-in listener
                document.getElementById('googleSignInBtn').addEventListener('click', () => window.handleGoogleSignIn());
            }
            // The actual form submission logic and Google sign-in will be handled by the module script
            // which has access to the Firebase auth object.
        }


        // --- REPLACED: Profile Dashboard Logic with Event Delegation ---
        const profileDashboardContent = document.getElementById('profileDashboardContent');

        function renderProfileDashboard() {
            if (window.currentUser) {
                // Logged-in view HTML
                const user = window.currentUser;
                const userInitial = user.displayName ? user.displayName[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : 'U');
                const userName = user.displayName || user.email;

                profileDashboardContent.innerHTML = `
                    <div class="space-y-6">
                        <div class="flex items-center gap-4">
                            <div class="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center font-bold text-2xl text-gray-600">${userInitial}</div>
                            <div>
                                <p class="font-bold text-xl text-gray-800">${userName}</p>
                                <p class="text-sm text-gray-500">Your Campus, Your Community, Your Nexbook.</p> 
                            </div>
                        </div>

                        <div class="grid grid-cols-1 gap-2 pt-6 border-t">
                            <button id="dashboardMyOrdersBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                                <span>My Orders</span>
                            </button>
                            <button id="dashboardMyBackpackBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4 9h16v11a2 2 0 01-2 2H6a2 2 0 01-2-2V9z" /><path stroke-linecap="round" stroke-linejoin="round" d="M9 9V4a3 3 0 013-3h0a3 3 0 013 3v5" /></svg>
                                <span>My Backpack</span>
                            </button>
                            <button id="dashboardEditProfileBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg>
                                <span>Edit Profile</span>
                            </button>
                            <button id="dashboardSettingsBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><circle cx="12" cy="12" r="3" /></svg>
                                <span>Settings</span>
                            </button>
                            <button id="dashboardThinklyBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.25 21.75l-.648-1.188a2.25 2.25 0 01-1.47-1.47l-1.188-.648 1.188-.648a2.25 2.25 0 011.47-1.47l.648-1.188.648 1.188a2.25 2.25 0 011.47 1.47l1.188.648-1.188.648a2.25 2.25 0 01-1.47 1.47z" /></svg>
                                <span>Ask Thinkly AI</span>
                            </button>
                            <a href="mailto:contact@nexbook.tech" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <span class="material-symbols-outlined w-6 h-6 text-gray-500 text-2xl">support_agent</span>
                                <span>Help & Support</span>
                            </a>
                            <button id="dashboardFeedbackBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                                <span>Feedback</span>
                            </button>
                            <button id="dashboardJoinTeamBtn" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                <span class="material-symbols-outlined w-6 h-6 text-gray-500 text-2xl">handshake</span>
                                <span>Join Our Team</span>
                            </button>
                        </div>

                        <div class="pt-6 border-t">
                            <h4 class="px-4 pb-2 text-sm font-semibold text-gray-500 uppercase tracking-wider">Quick Navigation</h4>
                            <div class="grid grid-cols-1 gap-2">
                                <button data-scroll-target="#academy-x" class="dashboard-scroll-btn w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.905 59.905 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0l-3.172 3.172a1 1 0 001.414 1.414l3.172-3.172m15.482 0l3.172 3.172a1 1 0 01-1.414 1.414l-3.172-3.172M12 6.072a9 9 0 01-9 9m9-9a9 9 0 009 9" /></svg>
                                    <span>AcademyX Courses</span>
                                </button>
                                <button data-scroll-target="#free-books" class="dashboard-scroll-btn w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" /></svg>
                                    <span>Free Books</span>
                                </button>
                                <button data-scroll-target="#gamification" class="dashboard-scroll-btn w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <span class="material-symbols-outlined w-6 h-6 text-gray-500 text-2xl">social_leaderboard</span>
                                    <span>Leaderboard</span>
                                </button>
                                <button data-scroll-target="#about-us" class="dashboard-scroll-btn w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" /></svg>
                                    <span>About Us</span>
                                </button>
                                <a href="checkportal.html" target="_blank" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <span class="material-symbols-outlined w-6 h-6 text-gray-500 text-2xl">verified</span>
                                    <span>Verify Credentials</span>
                                </a>
                                <a href="coat.html" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <span class="material-symbols-outlined w-6 h-6 text-gray-500 text-2xl">checkroom</span>
                                    <span>Winter Blazer / Lab Coat</span>
                                </a>
                                <button data-scroll-target="#study-material" class="dashboard-scroll-btn w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <span class="material-symbols-outlined w-6 h-6 text-gray-500 text-2xl">globe_book</span>
                                    <span>Study Material</span>
                                </button>
                                <a href="https://nexamigo.tech" target="_blank" rel="noopener noreferrer" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <span class="font-bold text-xl">NeX</span>
                                    <span>Explore NeX</span>
                                </a>
                                <div class="pt-2 border-t">
                                    <a href="https://t.me/TheNexbook" target="_blank" rel="noopener noreferrer" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                        <svg class="w-6 h-6 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                                        </svg>
                                        <span>Join Telegram Group</span>
                                    </a>
                                    <a href="https://whatsapp.com/channel/0029Vb7L6w50VycNRgg99Q1o" target="_blank" rel="noopener noreferrer" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                        <svg class="w-6 h-6 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                        </svg>
                                        <span>Join WhatsApp Group</span>
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div class="pt-6 border-t">
                            <h4 class="px-4 pb-2 text-sm font-semibold text-gray-500 uppercase tracking-wider">Legal</h4>
                            <div class="grid grid-cols-1 gap-2">
                                <a href="terms-and-conditions.html" target="_blank" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" /></svg>
                                    <span>Terms & Conditions</span>
                                </a>
                                <a href="privacy-policy.html" target="_blank" class="w-full text-left text-lg font-semibold text-gray-700 rounded-lg px-4 py-3 hover:bg-gray-100 flex items-center gap-4 button-animation">
                                    <svg class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>
                                    <span>Privacy Policy</span>
                                </a>
                            </div>
                        </div>

                        <div class="pt-6 border-t">
                            <button id="dashboardLogoutBtn" class="w-full text-lg font-semibold text-red-600 bg-red-50 rounded-lg px-4 py-3 hover:bg-red-100 text-left flex items-center gap-4 button-animation">
                                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                                <span>Logout</span>
                            </button>
                        </div>
                    </div>
                `;

                // 🔥 THIS IS THE FIX: Event Delegation on Parent Container
                // Instead of adding listeners to each ID, we listen to the whole container
                profileDashboardContent.onclick = (e) => {
                    const button = e.target.closest('button');
                    if (!button) return; // If click was not on a button, ignore

                    // Check which button was clicked by ID
                    if (button.id === 'dashboardMyOrdersBtn') {
                        renderOrdersModal(window.currentUser);
                        ModalManager.open('myOrdersModal');
                    } else if (button.id === 'dashboardMyBackpackBtn') {
                        renderBackpackModal(window.currentUser);
                        ModalManager.open('myBackpackModal');
                    } else if (button.id === 'dashboardEditProfileBtn') {
                        ModalManager.open('myBackpackModal');
                        renderEditProfileModal(window.currentUser);
                    }
                    else if (button.id === 'dashboardSettingsBtn') {
                        renderSettingsModal();
                    }
                    else if (button.id === 'dashboardThinklyBtn') {
                        ModalManager.closeUI('profileDashboardModal');
                        const thinklyHero = document.getElementById('thinkly-ai-hero');
                        if (thinklyHero) {
                            thinklyHero.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            setTimeout(() => thinklyHero.querySelector('#mainContainer')?.classList.add('UAbVe'), 500);
                        }
                    }
                    else if (button.id === 'dashboardFeedbackBtn') {
                        renderFeedbackModal();
                    }
                    else if (button.id === 'dashboardJoinTeamBtn') {
                        ModalManager.open('joinUsModal');
                    }
                    else if (button.id === 'dashboardLogoutBtn') {
                        ModalManager.open('logoutConfirmModal');
                    }
                    
                    // Handle Quick Navigation Buttons (with data-scroll-target)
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

            } else {
                // Logged-out view
                profileDashboardContent.innerHTML = `
                    <div class="text-center space-y-4">
                        <svg class="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        <h3 class="text-xl font-bold">Join the Community</h3>
                        <p class="text-gray-600">Login or create an account to manage your orders, backpack, and listings.</p>
                        <button id="dashboardLoginBtn" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Login / Register</button>
                    </div>
                `;
                
                // Attach login listener directly here since it's static
                const loginBtn = document.getElementById('dashboardLoginBtn');
                if(loginBtn) {
                    loginBtn.onclick = () => {
                        renderAuthView('login');
                        ModalManager.open('authModal');
                    };
                }
            }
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
                college: 'your College' // Placeholder
            };

            content.innerHTML = `
                <div class="flex-shrink-0 flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 backdrop-blur-md z-10">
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
                    <h2 class="text-3xl font-bold logo-font mb-4">Nexbook</h2>
                    <p class="text-gray-500 mb-8">Copyright © 2025, thenexbook.com</p>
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
            return JSON.parse(localStorage.getItem('nexBookBackpack')) || [];
        }

        function saveBackpack(backpack) {
            localStorage.setItem('nexBookBackpack', JSON.stringify(backpack));
        }

        function addToBackpack(item) {
            const backpack = getBackpack();
            // A more robust ID check, using title and price as a fallback unique key
            const uniqueId = item.id || `${item.title}-${item.price}`;
            if (!backpack.find(b => (b.id || `${b.title}-${b.price}`) === uniqueId)) {
                backpack.push({...item, uniqueId: uniqueId }); // Add a consistent uniqueId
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

            document.body.addEventListener('click', function(event) {
                const button = event.target.closest('[data-toggle="expand"]');
                if (!button || button.getAttribute('data-animating') === 'true') return;

                event.preventDefault();
                
                const controlsId = button.getAttribute('data-controls');
                const contentWrapper = document.getElementById(controlsId);
                if (!contentWrapper) return;

                button.setAttribute('data-animating', 'true');

                const isExpanding = contentWrapper.getAttribute('data-expanded') !== 'true';
                const initialHeight = initialMaxHeights[controlsId]; 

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
            return function(...args) {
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

        function renderMajors() {
            const courseSelectionContainer = document.getElementById('course-selection-container');
            // Clear skeleton loaders before adding real content
            courseSelectionContainer.innerHTML = '';
            let content = '';
            const majors = Object.entries(courseData);
            // Using a more robust class for targeting
            majors.forEach(([name, data]) => {
                content += `
                    <div class="cursor-pointer group course-major-item" data-major="${name}">
                        <div class="bg-white rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] ring-1 ring-black/5 overflow-hidden h-64 relative hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-500 transform hover:-translate-y-1.5">
                            <img src="${data.image}" class="w-full h-full object-cover transition-transform duration-400 group-hover:scale-105" alt="${name}" loading="lazy" fetchpriority="low" />
                            <div class="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/90 via-black/20 to-transparent backdrop-blur-[1px]"></div>
                            <div class="absolute inset-0 flex items-end justify-start p-6">
                                <h3 class="text-2xl font-bold text-white tracking-tight translate-y-2 group-hover:translate-y-0 transition-transform duration-500">${name}</h3>
                            </div>
                        </div>
                    </div>`;
            });
            courseSelectionContainer.innerHTML = content;
            const viewMoreContainer = document.getElementById('view-more-container-courses');
            const wrapper = document.getElementById('course-selection-container-wrapper');
            
            // Only show the "View More" button if there are more than 4 items
            // and the initial state of the wrapper is not expanded.
            if (majors.length > 2) {
                viewMoreContainer.classList.remove('hidden');
            }
            
            document.querySelectorAll('.course-major-item').forEach(card => {
                card.addEventListener('click', preventDoubleClick(function() { 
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
                case 'groups':
                    wrapper.appendChild(createTitle(courseModalState.major, isMobile));
                    const flexGroups = createCenteredFlexContainer();
                    Object.keys(courseData[courseModalState.major].groups).forEach(group => {
                        const button = document.createElement('button');
                        button.className = `bg-white h-auto min-h-[3rem] ${isMobile ? 'py-3 px-4 text-base' : 'py-2 px-6 text-md'} text-gray-800 border-2 border-gray-200 rounded-lg hover:bg-black hover:text-white hover:border-blue-600 button-animation`;
                        button.textContent = group;
                        button.onclick = preventDoubleClick(function() {
                            courseModalState.group = group;
                            courseModalState.step = 'subjects';
                            renderCourseModal();
                        });
                        flexGroups.appendChild(button);
                    });
                    wrapper.appendChild(flexGroups);
                    break;
                case 'subjects': // This case is for selecting a subject within a group
                    wrapper.appendChild(createBackButton(`Back to ${courseModalState.major}`, preventDoubleClick(() => {
                        courseModalState.step = 'groups'; renderCourseModal();
                    })));
                    wrapper.appendChild(createTitle(courseModalState.group, isMobile));
                    const flexSubjects = createCenteredFlexContainer();
                    courseData[courseModalState.major].groups[courseModalState.group].forEach(sub => {
                        const button = document.createElement('button');
                        button.className = `bg-white h-auto min-h-[3rem] ${isMobile ? 'py-3 px-4 text-base' : 'py-2 px-6 text-md'} text-gray-800 border-2 border-gray-200 rounded-lg hover:bg-black hover:text-white hover:border-blue-600 button-animation`;
                        button.textContent = sub;
                        button.onclick = preventDoubleClick(function() {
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
                          button.className = `bg-white ${isMobile ? 'h-14 w-28 text-lg' : 'h-12 w-24 text-lg'} border-2 border-gray-200 rounded-lg hover:bg-black hover:text-white hover:border-blue-600 button-animation`;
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
                                <select id="conditionSort" class="appearance-none bg-gray-100 border border-gray-200 text-gray-700 py-2 pl-3 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-white focus:border-blue-500 text-sm font-semibold">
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
                            const verifiedHtml = book.verified ? `<div class="inline-flex items-center gap-1.5 text-black text-sm font-semibold"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg><span>Nexbook Verified</span></div>` : '<div class="h-5"></div>';
                            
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
            
            // DON'T close the course modal, so the user stays exactly where they are!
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
                <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 backdrop-blur-md z-10">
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
                            <div><label class="font-semibold text-gray-700">Full Name</label><input name="fullName" required placeholder="Enter your full name" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" autocomplete="name"/></div>
                            <div><label class="font-semibold text-gray-700">Phone Number / WhatsApp</label><input name="phone" required placeholder="For delivery updates" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                            <div><label class="font-semibold text-gray-700">Email Address</label><input name="email" type="email" required placeholder="For order confirmation" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                            <div><label class="font-semibold text-gray-700">Quantity</label><input name="quantity" type="number" required placeholder="e.g. 1" value="1" min="1" class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"/></div> 
                            <div><label class="font-semibold text-gray-700">Delivery Location (College)</label><select name="deliveryLocation" class="w-full p-2 border border-gray-300 rounded-md"><option>Library Entrance</option><option>Cafeteria</option><option>Main Gate</option></select></div>
                            <div><label class="font-semibold text-gray-700">Delivery Date</label><div class="grid grid-cols-2 gap-4">${deliveryDates.map(date => `<label class="flex-1"><input type="radio" name="deliveryDate" value="${date}" required class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">${date}</div></label>`).join('')}</div></div>
                            <div><label class="font-semibold text-gray-700">Payment Method</label><div class="grid grid-cols-2 gap-4"><label class="flex-1"><input type="radio" name="paymentMethod" value="POD" checked class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">Pay on Delivery</div></label><label class="flex-1"><input type="radio" name="paymentMethod" value="Online" class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">Pay Online</div></label></div></div>
                            <div class="pt-4 space-y-2"><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I confirm the details are correct.</label><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I agree to Nexbook’s safety & privacy guidelines.</label></div>
                            <button type="submit" class="w-full h-12 text-lg bg-black text-white rounded-lg font-semibold button-animation">Place Order Now</button>
                            <button type="button" id="addToBackpackBtnCheckout" class="w-full h-12 mt-3 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-lg font-semibold flex items-center justify-center button-animation">Add to Backpack</button>
                        </div>
                    </form>
                </div>`;

            document.getElementById('addToBackpackBtnCheckout').onclick = preventDoubleClick(function() {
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
                    content += `<a href="${syllabusData[category][subject]}" target="_blank" class="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-blue-100 transition-colors button-animation"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-black flex-shrink-0"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg><span class="font-semibold">${subject}</span></a>`;
                }
                content += `</div></div>`;
            }
            syllabusContent.innerHTML = content;
        }

        function renderPyqModal() {
            const pyqContent = document.getElementById('pyqContent');
            if (!pyqContent) return;
            let content = '<div class="p-6"><button onclick="openUnifiedModal(\'pyq\')" class="w-full py-4 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg><span>Browse Previous Year Questions</span></button></div>';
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

        window.openUnifiedModal = function(tab = 'pyq', fromHistory = false) {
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
                modal.className = 'fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-0 md:p-4 overflow-hidden';
                modal.style.cssText = 'background-color: rgba(0,0,0,0.4);';
                // Show a lightweight skeleton while content loads
                modal.innerHTML = `<div class="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col" style="max-height:90vh"><div class="px-6 py-5 border-b border-gray-100 flex items-center justify-between"><div class="h-5 w-32 bg-gray-200 rounded animate-pulse"></div><button onclick="closeUnifiedModal()" class="text-gray-400 hover:text-gray-600 p-1">&times;</button></div><div class="flex-1 flex items-center justify-center py-16"><div style="width:36px;height:36px;border:4px solid #e5e7eb;border-top-color:#3b82f6;border-radius:50%;animation:spin 0.8s linear infinite"></div></div></div>`;
                modal.onclick = function(e) {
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
            switch(tab) {
                case 'pyq': return pyqData;
                case 'notes': return notesData;
                case 'assignments': return assignmentsData;
                case 'practicals': return practicalsData;
                case 'other': return {}; // Placeholder for now
                default: return {};
            }
        }

        function getColorScheme(tab) {
            switch(tab) {
                case 'pyq': return { from: 'blue-500', to: 'blue-600', light: 'blue-50', hover: 'blue-100', border: 'blue-300', text: 'blue-600' };
                case 'notes': return { from: 'green-500', to: 'green-600', light: 'green-50', hover: 'green-100', border: 'green-300', text: 'green-600' };
                case 'assignments': return { from: 'purple-500', to: 'purple-600', light: 'purple-50', hover: 'purple-100', border: 'purple-300', text: 'purple-600' };
                case 'practicals': return { from: 'orange-500', to: 'orange-600', light: 'orange-50', hover: 'orange-100', border: 'orange-300', text: 'orange-600' };
                case 'other': return { from: 'red-500', to: 'red-600', light: 'red-50', hover: 'red-100', border: 'red-300', text: 'red-600' };
                default: return { from: 'gray-500', to: 'gray-600', light: 'gray-50', hover: 'gray-100', border: 'gray-300', text: 'gray-600' };
            }
        }

        function getTabTitle(tab) {
            switch(tab) {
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

        // Helper function: Parse OTHER_RESOURCES_DATA HTML string
        function parseOtherResourcesHTML(htmlString) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(htmlString, 'text/html');
            const links = doc.querySelectorAll('a');
            const results = [];
            
            links.forEach(link => {
                const name = link.textContent.trim();
                const url = link.getAttribute('href');
                if (name && url) {
                    results.push({
                        degree: 'Other Resources',
                        subject: '',
                        semester: '',
                        name: name,
                        url: url,
                        searchText: name.toLowerCase()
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
                                    <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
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
                                    <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div class="flex-1 overflow-y-auto px-6 pb-6">
                            <div class="space-y-3">
                                ${OTHER_RESOURCES_DATA}
                            </div>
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
                                    <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div class="flex-1 overflow-y-auto px-6 pb-6">
                            <div class="space-y-3">
                            ${filteredDegrees.map(degree => {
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
                                <button onclick="selectDegree('${degree.replace(/'/g, "\\'")}')" 
                                    class="group w-full bg-white rounded-[22px] border border-black/[0.06] shadow-[0_10px_28px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_30px_rgba(0,0,0,0.12)] hover:-translate-y-[3px] transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] ${borderColor}">
                                    <div class="flex items-center justify-between p-5">
                                        <div class="flex items-center gap-4">
                                            <div class="w-12 h-12 rounded-full bg-[#F2F2F7] flex items-center justify-center group-hover:scale-105 transition-transform duration-[250ms]">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="1.5"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>
                                            </div>
                                            <div class="text-left">
                                                <h3 class="text-[17px] font-semibold text-black">${degree}</h3>
                                                <p class="text-[13px] text-gray-500 mt-0.5">Explore materials</p>
                                            </div>
                                        </div>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400"><polyline points="9 18 15 12 9 6"></polyline></svg>
                                    </div>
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
                                    <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div class="flex-1 overflow-y-auto px-6 pb-6">
                            <div class="space-y-3">
                            ${filteredSubjects.map(subject => {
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
                                    return `
                                        <button onclick="selectSubject('${subject.replace(/'/g, "\\'")}')" 
                                            class="group w-full bg-white rounded-[22px] border border-black/[0.06] shadow-[0_10px_28px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_30px_rgba(0,0,0,0.12)] hover:-translate-y-[3px] transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] ${borderColor}">
                                            <div class="flex items-center justify-between p-5">
                                                <div class="flex items-center gap-4">
                                                    <div class="w-12 h-12 rounded-full bg-[#F2F2F7] flex items-center justify-center group-hover:scale-105 transition-transform duration-[250ms]">
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="1.5"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                                                    </div>
                                                    <div class="text-left">
                                                        <h4 class="text-[17px] font-semibold text-black">${subject}</h4>
                                                        <p class="text-[13px] text-gray-500 mt-0.5">View files</p>
                                                    </div>
                                                </div>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-400"><polyline points="9 18 15 12 9 6"></polyline></svg>
                                            </div>
                                        </button>`;
                                } else {
                                    return `
                                        <a href="${subjectData}" target="_self"
                                            class="group flex items-center gap-3 p-5 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_10px_28px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_30px_rgba(0,0,0,0.12)] hover:-translate-y-[3px] transition-all duration-[250ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                                            <span class="font-semibold text-[15px] text-black">${subject}</span>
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
                                    <button id="rightSearchBtn" type="button" class="flex-shrink-0 p-2 rounded-full bg-black hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-md hover:shadow-lg" style="cursor: pointer;">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div class="flex-1 overflow-y-auto px-6 pb-6">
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
                            <div class="mb-6">
                                <h5 class="text-[22px] font-semibold text-black mb-3 px-1">
                                    ${semester}
                                </h5>
                                <div class="space-y-3">`;
                        
                        files.forEach(file => {
                            // Define current context for sharing
                            const currentDegree = unifiedModalState.selectedDegree || 'General';
                            const currentSubject = unifiedModalState.selectedSubject || 'General';
                            const currentType = unifiedModalState.activeTab; // pyq, notes, etc.
                            
                            contentHtml += `
                                <div class="group flex items-center gap-3 p-4 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_5px_15px_rgba(0,0,0,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                                    
                                    <div class="w-10 h-10 rounded-full bg-[#F2F2F7] flex items-center justify-center flex-shrink-0 text-black">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                                    </div>
                                    
                                    <a href="${file.url}" target="_self" class="pdf-link flex-1 min-w-0 text-left">
                                        <h4 class="font-semibold text-[15px] text-gray-800 truncate group-hover:text-black transition-colors">${file.name}</h4>
                                        <p class="text-[12px] text-gray-500">Click to view PDF</p>
                                    </a>

                                    <button ontouchstart="this.style.opacity='0.7'" ontouchend="this.style.opacity='1'" onclick="window.shareResource('${file.name.replace(/'/g, "\\'")}', '${currentType}', '${currentDegree}', '${currentSubject}')" 
                                            class="w-10 h-10 rounded-full bg-green-50 hover:bg-green-100 flex items-center justify-center text-green-600 transition-colors shadow-sm"
                                            title="Share this resource">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
                                    </button>
                                    
                                    <a href="${file.url}" target="_self" class="pdf-link w-10 h-10 rounded-full bg-blue-50 hover:bg-blue-100 flex items-center justify-center text-black transition-colors">
                                         <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                    </a>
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
                <div class="bg-[#F5F5F7] w-full h-full md:h-screen flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.3)]" onclick="event.stopPropagation()">
                    
                    <!-- Fixed Top Bar with Navigation and Gradient -->
                    <div class="flex-shrink-0 border-b border-white/20 modal-header-gradient" style="${headerGradient}">
                        <div class="flex items-center justify-between px-3 py-3 md:px-5 md:py-4">
                            <div class="flex items-center gap-2 flex-1 min-w-0">
                                ${hasBack ? `
                                    <button onclick="goBack()" class="flex-shrink-0 w-8 h-8 md:w-9 md:h-9 flex items-center justify-center rounded-full ${buttonBgClass} backdrop-blur-sm hover:bg-white transition-all active:scale-95 shadow-sm">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-gray-700"><polyline points="15 18 9 12 15 6"></polyline></svg>
                                    </button>
                                ` : ''}
                                <h2 class="text-[17px] md:text-[22px] font-bold text-white truncate leading-tight">${breadcrumb}</h2>
                            </div>
                            <button onclick="closeUnifiedModal()" class="flex-shrink-0 w-8 h-8 md:w-9 md:h-9 flex items-center justify-center rounded-full ${buttonBgClass} backdrop-blur-sm hover:bg-white transition-all active:scale-95 shadow-sm">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-gray-700"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                        </div>
                        
                        <!-- Premium Pill-Shaped Tabs - Conditionally Show Only Tabs With Data -->
                        <div class="flex gap-1.5 md:gap-2 overflow-x-auto px-3 pb-3 md:px-5 md:pb-4 no-scrollbar">
                            ${(() => {
                                const tabs = [];
                                // Check if each tab has data before displaying
                                if (pyqData && (!selectedDegree || (pyqData[selectedDegree] && (!selectedSubject || pyqData[selectedDegree][selectedSubject])))) {
                                    tabs.push(`<button onclick="switchTab('pyq')" class="flex-shrink-0 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-semibold text-[12px] md:text-[13px] whitespace-nowrap transition-all duration-300 ease-out transform ${activeTab === 'pyq' ? 'bg-white/95 text-black shadow-lg scale-105' : 'bg-white/40 text-white hover:bg-white/60 hover:scale-102'}">
                                        📝 PYQ
                                    </button>`);
                                }
                                if (notesData && (!selectedDegree || (notesData[selectedDegree] && (!selectedSubject || notesData[selectedDegree][selectedSubject])))) {
                                    tabs.push(`<button onclick="switchTab('notes')" class="flex-shrink-0 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-semibold text-[12px] md:text-[13px] whitespace-nowrap transition-all duration-300 ease-out transform ${activeTab === 'notes' ? 'bg-white/95 text-orange-600 shadow-lg scale-105' : 'bg-white/40 text-white hover:bg-white/60 hover:scale-102'}">
                                        📚 Notes
                                    </button>`);
                                }
                                if (assignmentsData && (!selectedDegree || (assignmentsData[selectedDegree] && (!selectedSubject || assignmentsData[selectedDegree][selectedSubject])))) {
                                    tabs.push(`<button onclick="switchTab('assignments')" class="flex-shrink-0 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-semibold text-[12px] md:text-[13px] whitespace-nowrap transition-all duration-300 ease-out transform ${activeTab === 'assignments' ? 'bg-white/95 text-green-600 shadow-lg scale-105' : 'bg-white/40 text-white hover:bg-white/60 hover:scale-102'}">
                                        ✍️ Assignments
                                    </button>`);
                                }
                                if (practicalsData && (!selectedDegree || (practicalsData[selectedDegree] && (!selectedSubject || practicalsData[selectedDegree][selectedSubject])))) {
                                    tabs.push(`<button onclick="switchTab('practicals')" class="flex-shrink-0 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-semibold text-[12px] md:text-[13px] whitespace-nowrap transition-all duration-300 ease-out transform ${activeTab === 'practicals' ? 'bg-white/95 text-purple-600 shadow-lg scale-105' : 'bg-white/40 text-white hover:bg-white/60 hover:scale-102'}">
                                        🔬 Practicals
                                    </button>`);
                                }
                                return tabs.join('');
                            })()}
                            ${(() => {
                                // Always show "Other Resources" tab
                                const otherTabActive = activeTab === 'other';
                                return `<button onclick="switchTab('other')" class="flex-shrink-0 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-semibold text-[12px] md:text-[13px] whitespace-nowrap transition-all duration-300 ease-out transform ${otherTabActive ? 'bg-white/95 text-red-600 shadow-lg scale-105' : 'bg-white/40 text-white hover:bg-white/60 hover:scale-102'}">✨ Other Resources</button>`;
                            })()}
                        </div>
                    </div>
                    
                    <!-- Scrollable Content Area -->
                    <div class="flex-1 min-h-0 w-full relative bg-[#F5F5F7]">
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

        window.switchTab = async function(tab) {
            await ensureHeavyStudyDataLoaded(tab);
            unifiedModalState.activeTab = tab;
            unifiedModalState.selectedDegree = null;
            unifiedModalState.selectedSubject = null;
            unifiedModalState.filterText = '';
            renderUnifiedModal();
        };

        window.selectDegree = function(degree) {
            unifiedModalState.selectedDegree = degree;
            unifiedModalState.filterText = '';
            renderUnifiedModal();
        };

        window.selectSubject = function(subject) {
            unifiedModalState.selectedSubject = subject;
            unifiedModalState.filterText = '';
            renderUnifiedModal();
        };

        window.goBack = function() {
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

        window.closeUnifiedModal = function(fromHistory = false) {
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
        
        window.openPyqDegreeModal = function(degree, fromHistory = false) {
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
                        <a href="${subjectData}" target="_self" class="pdf-link flex items-center gap-2 p-4 bg-gray-50 rounded-lg hover:bg-blue-100 transition-colors border border-gray-200" data-pdf-url="${subjectData}" data-pdf-title="${subject}">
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
                modal.onclick = function(e) { if (e.target === modal) closePyqNavigationModal(); };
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
        
        window.openPyqSubjectModal = function(degree, subject) {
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
                            <a href="${file.url}" target="_self" class="pdf-link flex items-center gap-3 p-3 bg-white rounded-lg hover:bg-blue-50 transition-colors border border-gray-200 hover:border-blue-300 group" data-pdf-url="${file.url}" data-pdf-title="${file.name}">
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

        window.goBackPyq = function() {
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
        
        window.closePyqNavigationModal = function(fromHistory = false) {
            const modal = document.getElementById('pyqNavigationModal');
            if (modal) modal.remove();
            pyqModalStack = [];
            
            // Go back in history ONLY if not already handling popstate
            if (!fromHistory) {
                history.back();
            }
        };

        // History API: Handle back button navigation
        window.addEventListener('popstate', function(event) {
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
                        modal.onclick = function(e) { if (e.target === modal) closePyqNavigationModal(); };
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
        
        window.openNotesDegreeModal = function(degree) {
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
                modal.onclick = function(e) { if (e.target === modal) modal.remove(); };
                document.body.appendChild(modal);
            }
            
            notesModalStack = [{ degree, content, title: `${degree} - Notes` }];
            updateNotesModal();
        };
        
        window.openNotesSubjectModal = function(degree, subject) {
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
        
        window.goBackNotes = function() {
            if (notesModalStack.length > 1) {
                notesModalStack.pop();
                updateNotesModal();
            }
        };

        // Assignments Modal Functions with Navigation Stack
        let assignmentsModalStack = [];
        
        window.openAssignmentsDegreeModal = function(degree) {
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
                modal.onclick = function(e) { if (e.target === modal) modal.remove(); };
                document.body.appendChild(modal);
            }
            
            assignmentsModalStack = [{ degree, content, title: `${degree} - Assignments` }];
            updateAssignmentsModal();
        };
        
        window.openAssignmentsSubjectModal = function(degree, subject) {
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
        
        window.goBackAssignments = function() {
            if (assignmentsModalStack.length > 1) {
                assignmentsModalStack.pop();
                updateAssignmentsModal();
            }
        };

        // Practicals Modal Functions with Navigation Stack
        let practicalsModalStack = [];
        
        window.openPracticalsDegreeModal = function(degree) {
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
                modal.onclick = function(e) { if (e.target === modal) modal.remove(); };
                document.body.appendChild(modal);
            }
            
            practicalsModalStack = [{ degree, content, title: `${degree} - Practicals` }];
            updatePracticalsModal();
        };
        
        window.openPracticalsSubjectModal = function(degree, subject) {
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
        
        window.goBackPracticals = function() {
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
                <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 backdrop-blur-md z-10">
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
                        <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                            <p class="font-semibold text-blue-900">Stream: ${sellFlowState.primary}</p>
                            <p class="text-blue-800">Subject: ${sellFlowState.secondary}</p>
                        </div>
                        
                        <div>
                            <label class="block font-semibold text-gray-700 mb-2">Book Title *</label>
                            <input type="text" name="bookTitle" required placeholder="e.g., Mathematics Textbook Part 1" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                        </div>
                        
                        <div>
                            <label class="block font-semibold text-gray-700 mb-2">Author Name</label>
                            <input type="text" name="authorName" placeholder="e.g., R.D. Sharma (Optional)" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                        </div>
                        
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block font-semibold text-gray-700 mb-2">Condition *</label>
                                <select name="condition" required class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="">Select</option>
                                    <option value="Like New">Like New</option>
                                    <option value="Good">Good</option>
                                    <option value="Fair">Fair</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-semibold text-gray-700 mb-2">Price (₹) *</label>
                                <input type="number" name="price" required placeholder="e.g., 250" min="0" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                            </div>
                        </div>
                        
                        <div>
                            <label class="block font-semibold text-gray-700 mb-2">Your WhatsApp Number *</label>
                            <input type="tel" name="whatsapp" required placeholder="e.g., 9876543210" pattern="[0-9]{10}" class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                        </div>
                        
                        <div>
                            <label class="block font-semibold text-gray-700 mb-2">Additional Details</label>
                            <textarea name="details" rows="3" placeholder="Any additional information about the book..." class="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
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
                        
                        <button type="submit" class="w-full bg-black text-white font-bold py-4 px-6 rounded-lg hover:bg-blue-700 transition-colors button-animation">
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
                const imgInput   = form.querySelector('#sellBookImgInput');
                const imgWrapper = form.querySelector('#sellBookImgUploadWrapper');
                const hiddenImg  = form.querySelector('#sellBookImgUrl');
                const submitBtn  = form.querySelector('button[type="submit"]');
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

            switch(studyMaterialFlowState.stage) {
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
                    const years = Array.from({length: 11}, (_, i) => 2025 - i); // 2025 to 2015
                    if (type === 'PYQ') {
                         yearContent += `<button class="flow-btn w-full p-4 text-left border rounded-lg hover:bg-gray-100 transition-colors bg-blue-50 border-blue-200 font-bold button-animation" data-value="PYQ Pack">PYQ Pack</button><hr class="my-4">`;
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
                btn.onclick = preventDoubleClick(function() {
                    const value = btn.dataset.value;
                    let shouldContinueFlow = true;

                    switch(studyMaterialFlowState.stage) {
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
                btn.onclick = preventDoubleClick(function() {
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
                    ${extraButton ? `<a href="${extraButton.link}" target="_blank" id="${id}-extra-btn" class="view-toggle-btn bg-black text-white hover:bg-blue-700 inline-block hidden">${extraButton.text}</a>` : ''}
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
                    <div class="course-card bg-white rounded-xl shadow-sm overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-[1.02]" data-index="${index}">
                        <img src="${course.imageUrl}" alt="${course.name}" class="w-full h-40 object-cover" loading="lazy" fetchpriority="low" onerror="this.src='https://placehold.co/600x240/F0F0F0/333?text=Image+Unavailable'" width="600" height="240">
                        <div class="p-5">
                            <div class="flex justify-between items-start gap-4">
                                <div>
                                    <p class="text-sm font-semibold text-gray-950">${course.provider}</p>
                                    <h3 class="text-lg font-bold mt-1 text-gray-900">${course.name}</h3>
                                    <p class="text-sm text-gray-500 mt-2">Duration: ${course.short_duration}</p>
                                </div>
                                <div class="flex-shrink-0">
                                     <img src="${course.logo}" alt="${course.provider} Logo" class="h-12 w-auto object-contain" loading="lazy" fetchpriority="low" onerror="this.src='mit.png'">
                                </div>
                            </div>
                        </div>
                        <div class="course-details px-5">
                            <p class="text-gray-600 text-sm">${course.description}</p>
                            ${topicsHTML}
                            <a href="${course.link}" target="_blank" aria-label="Start learning ${course.name}" class="block w-full text-center bg-black text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors button-animation text-base mt-4">Start Learning</a>
                        </div>
                        <div class="bg-gray-50/70 px-5 py-3 text-center text-xs font-semibold text-gray-500 border-t border-gray-200 flex items-center justify-center gap-2">
                            <div class="plus-icon text-indigo-500 font-bold text-lg leading-none">+</div>
                            <span>View Details</span>
                        </div>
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

            renderAcademyXSection({
                id: 'universities',
                title: 'Top Universities',
                wrapperClass: 'bg-white p-6 md:p-8 rounded-2xl shadow-lg',
                gridClass: 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6',
                data: academyXData.universities,
                itemRenderer: uni => `
                    <a href="${uni.link}" target="_blank" 
                       class="relative block rounded-xl shadow-lg overflow-hidden h-52 bg-gray-700 bg-center bg-cover
                              transform transition-all duration-300 hover:scale-105 hover:shadow-2xl" 
                       style="background-image: url('${uni.imageUrl}')">
                        
                        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                        
                        <div class="absolute inset-0 p-4 flex flex-col justify-end">
                            <h3 class="font-playfair text-white text-lg font-bold">${uni.name}</h3>
                            <p class="bg-black text-white text-xs font-semibold mt-2 px-3 py-1 rounded-full w-fit">${uni.courses.toLocaleString()} courses</p>
                        </div>
                    </a>`,
                extraButton: { link: 'https://www.classcentral.com/universities', text: 'View All Universities' }
            });
            
             renderAcademyXSection({
                id: 'subjects',
                title: 'Subjects',
                gridClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8',
                wrapperClass: 'bg-white p-6 md:p-8 rounded-2xl shadow-lg',
                data: subjectsData,
                itemRenderer: (subject, index) => `
                    <div class="subject-item bg-white rounded-lg shadow-lg overflow-hidden transform transition-transform duration-300 hover:scale-105 hover:shadow-2xl cursor-pointer" data-subject-index="${index}">
                        <img src="${subject.imageUrl}" alt="${subject.name}" class="w-full h-48 object-cover" loading="lazy" fetchpriority="low">
                        <div class="p-6">
                            <h2 class="text-2xl font-bold text-gray-900 mb-2 font-playfair">${subject.name}</h2>
                            <p class="text-gray-700 mb-4 text-base">${subject.description}</p>
                            <button class="view-details-subject-btn inline-block ${subject.buttonColor} text-white font-semibold py-2 px-4 rounded-md ${subject.buttonHoverColor} transition-colors duration-300" data-subject-index="${index}">View Details</button>
                        </div>
                    </div>
                `,
                extraButton: { link: 'https://www.classcentral.com/subjects', text: 'View All Subjects' }
            });
            
             document.querySelectorAll('.subject-item, .view-details-subject-btn').forEach(el => {
                el.addEventListener('click', preventDoubleClick(function(e) {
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
                                <a href="${subject.link}" target="_blank" class="block w-full text-center bg-black text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors button-animation mt-6">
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
            
            if(results.length > 0) {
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
            mobileStudyToggle.addEventListener('click', function() {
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
            mobileGroupsToggle.addEventListener('click', function() {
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
                <div class="flex items-center justify-between p-4 border-b sticky top-0 bg-white/80 backdrop-blur-md z-10">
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
                        <span class="font-bold text-blue-500">ⓘ</span>
                    </button>
                </div>`;

             const confirmation = `
                <div class="pt-4 space-y-2 border-t"><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I confirm the details are correct.</label><label class="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" required />I agree to Nexbook’s safety & privacy guidelines.</label></div>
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
                            <label class="block font-semibold text-gray-700 mb-2">Book Photo <span class="text-gray-400 font-normal text-sm">*</span></label>
                            <div id="freeBookImgUploadWrapper" data-imgbb-zone="1"
                                 style="border:2px dashed #d1d5db;border-radius:12px;padding:24px;text-align:center;cursor:pointer;transition:border-color 0.2s;background:#fafafa;"
                                 onclick="document.getElementById('freeBookImgInput').click()"
                                 onmouseenter="this.style.borderColor='#3b82f6'" onmouseleave="this.style.borderColor='#d1d5db'">
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="1.5" style="margin:0 auto 8px;display:block;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                <p style="color:#6b7280;font-size:13px;font-weight:600;">Tap to upload book photo</p>
                                <p style="color:#9ca3af;font-size:11px;margin-top:3px;">JPG · PNG · WEBP · Max 10 MB</p>
                            </div>
                            <input type="file" id="freeBookImgInput" accept="image/*" style="display:none;"
                                   data-imgbb-upload data-imgbb-wrapper="freeBookImgUploadWrapper" data-imgbb-hidden="freeBookImgUrl" required>
                            <input type="hidden" id="freeBookImgUrl" name="imageUrl">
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
                 backpackFreeBtn.onclick = preventDoubleClick(function() {
                    // Only mark as FREE if it's genuinely a free book flow.
                    // The bookDetails object for a paid book won't have a price of 0.
                    const isTrulyFree = bookDetails.price === 0 || bookDetails.price === 'FREE';
                    const item = isTrulyFree ? {...bookDetails, price: 'FREE'} : bookDetails;
                    addToBackpack(item);
                });
            } 
            freeBookModalContent.querySelectorAll('.pickup-buddy-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                   ModalManager.open('pickupBuddyModal');
                });
            });
            
            freeBookModalContent.querySelectorAll('.rules-collapsible-button').forEach(btn => {
                btn.addEventListener('click', preventDoubleClick(function(e) {
                    const isExpanding = e.currentTarget.getAttribute('aria-expanded') === 'false';
                    e.currentTarget.setAttribute('aria-expanded', isExpanding);
                    const panel = e.currentTarget.nextElementSibling;
                    panel.classList.toggle('expanded');
                    const content = document.getElementById('rules-free-content');
                    if(isExpanding) {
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
                    btn.addEventListener('click', preventDoubleClick(function(e) {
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
            
            const timeSelector = document.getElementById('time-selector-freebook');
            if (timeSelector) {
                const timeInput = document.getElementById('pickupTimeInput');
                timeSelector.addEventListener('click', (e) => {
                    if (e.target.classList.contains('segment')) {
                        timeSelector.querySelector('.active').classList.remove('active');
                        e.target.classList.add('active');
                        timeInput.value = e.target.dataset.value;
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

            myBackpackContent.innerHTML = `<div class="flex items-center justify-center h-48"><div class="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>`;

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
                    btn.addEventListener('click', function() {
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
                <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 backdrop-blur-md z-10">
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
                            <div><label class="font-semibold text-gray-700">Delivery Date</label><div class="grid grid-cols-2 gap-4">${deliveryDates.map(date => `<label class="flex-1"><input type="radio" name="deliveryDate" value="${date}" required class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">${date}</div></label>`).join('')}</div></div>
                            <div><label class="font-semibold text-gray-700">Payment Method</label><div class="grid grid-cols-2 gap-4"><label class="flex-1"><input type="radio" name="paymentMethod" value="POD" checked class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">Pay on Delivery</div></label><label class="flex-1"><input type="radio" name="paymentMethod" value="Online" class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-black peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">Pay Online</div></label></div></div>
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
                            showToast('Nexbook installed successfully! 🎉');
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
                                'Install Nexbook on iOS',
                                'Follow these steps',
                                '1. Tap the Share button (⬆️) in Safari\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" to install Nexbook'
                            );
                        } else if (isAndroid) {
                            showSuccessModal(
                                'Install Nexbook on Android',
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
            
            // Initialize Join Us Modal Founder Card Click
            const founderMessageCard = document.getElementById('founderMessageCard');
            if (founderMessageCard) {
                founderMessageCard.addEventListener('click', () => {
                    console.log('💬 Founder Message Card Clicked - Opening Founder Modal');
                    // You can open a founder message modal here if needed
                    // For now, it stays within the Join Us modal
                });
            }
            
            setupScrollAnimations();
            
            document.querySelectorAll('.expandable-content-wrapper').forEach(wrapper => {
                wrapper.setAttribute('data-expanded', 'false');
            });
            
            if (document.querySelectorAll('#study-material-grid > *').length > 4) {
                 document.getElementById('view-more-container-study').classList.remove('hidden');
            }
            
            document.querySelectorAll('.essential-buy-btn').forEach(btn => {
                btn.addEventListener('click', preventDoubleClick(function(e) {
                    const item = e.currentTarget.dataset.item;
                    const price = e.currentTarget.dataset.price;
                    handleEssentialAction('buy', item, price);
                }));
            });

            document.querySelectorAll('.essential-sell-btn').forEach(btn => { 
                btn.addEventListener('click', preventDoubleClick(function(e) {
                    const item = e.currentTarget.dataset.item;
                    handleEssentialAction('sell', item);
                }));
            });

             document.querySelectorAll('.freebook-action-btn').forEach(btn => {
                btn.addEventListener('click', preventDoubleClick(function() {
                    renderFreeBookModal(btn.dataset.action);
                }));
            });
            document.getElementById('claim-now-btn').addEventListener('click', preventDoubleClick(function() {
                renderFreeBookModal('grab');
            }));
            document.getElementById('claim-now-img-link').addEventListener('click', preventDoubleClick(function(e) {
                e.preventDefault();
                renderFreeBookModal('grab');
            }));

            // Trading Simplified Card Logic (Overlay removed as per request)
            // The "View Steps" button inside the card now handles the expand/collapse functionality.
            // No additional JavaScript is needed for the card itself.
            
        }
        
        // --- ONE-TIME INITIALIZATION ---
        document.addEventListener('DOMContentLoaded', () => {
            // Initialize history state to prevent website close on back button
            if (!history.state || !history.state.home) {
                history.replaceState({home: true}, '', window.location.pathname);
            }
            
            document.getElementById('logoLink').addEventListener('click', (e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            
            const requestBookBtnNav = document.getElementById('requestBookBtnNav');
            if (requestBookBtnNav) {
                requestBookBtnNav.addEventListener('click', preventDoubleClick(() => ModalManager.open('requestModal')));
            }
            
            document.getElementById('postRequestBtn').addEventListener('click', preventDoubleClick(function() {
                 ModalManager.close('requestModal');
                 showToast('Your book request has been posted!');
            }));
            
            document.getElementById('sellBookBtnHero').addEventListener('click', preventDoubleClick(() => { renderSellForm('Book'); ModalManager.open('sellBookModal'); })); 
            document.querySelector('.sell-book-footer').addEventListener('click', preventDoubleClick(function(e) {
                e.preventDefault();
                renderSellForm('Book'); 
                renderSellForm('Book');
                ModalManager.open('sellBookModal');
            }));

            document.getElementById('syllabusBtn').addEventListener('click', preventDoubleClick(() => ModalManager.open('syllabusModal'))); 
            document.getElementById('pyqBtn').addEventListener('click', preventDoubleClick(() => openUnifiedModal('pyq'))); 
            document.getElementById('practicalsBtn').addEventListener('click', preventDoubleClick(() => openUnifiedModal('practicals'))); 
            document.getElementById('assignmentsBtn').addEventListener('click', preventDoubleClick(() => openUnifiedModal('assignments'))); 
            document.getElementById('notesBtn').addEventListener('click', preventDoubleClick(() => openUnifiedModal('notes'))); 
            document.getElementById('timeTableBtn').addEventListener('click', preventDoubleClick(() => ModalManager.open('timeTableModal'))); 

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
                        btn.onclick = preventDoubleClick(function() {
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
                btn.addEventListener('click', preventDoubleClick(function() {
                    const item = btn.dataset.item;
                    const price = parseInt(btn.dataset.price, 10) || 0;
                    handleEssentialAction('buy', item, price);
                }));
            });

            document.querySelectorAll('.essential-sell-btn').forEach(btn => {
                btn.addEventListener('click', preventDoubleClick(function() {
                    const item = btn.dataset.item;
                    handleEssentialAction('sell', item);
                }));
            });

            // Counter Animation Function
            function animateCounter(element, target, duration = 2000) {
                if (!element || Number.isNaN(target)) return;

                const start = 0;
                const increment = target / (duration / 16); // 60fps
                let current = start;
                
                const timer = setInterval(() => {
                    current += increment;
                    if (current >= target) {
                        current = target;
                        clearInterval(timer);
                    }
                    
                    // Format number with commas for Indian numbering system
                    element.textContent = Math.floor(current).toLocaleString('en-IN');
                }, 16);
            }

            // Initialize counter animations when elements come into view
            function initCounterAnimations() {
                const counterElements = document.querySelectorAll('.counter-number');
                if (!counterElements.length) return;

                const observerOptions = {
                    threshold: 0.3,
                    rootMargin: '0px 0px -80px 0px'
                };

                const counterObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        const alreadyAnimated = entry.target.dataset.counterAnimated === 'true';
                        const target = parseInt(entry.target.dataset.target, 10);
                        if (entry.isIntersecting && !alreadyAnimated && !Number.isNaN(target)) {
                            entry.target.dataset.counterAnimated = 'true';
                            entry.target.classList.add('animated');
                            animateCounter(entry.target, target);
                        }
                    });
                }, observerOptions);

                counterElements.forEach(element => {
                    counterObserver.observe(element);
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
                const aboutNexbookResponses = {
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
                    return normalizedKey ? aboutNexbookResponses[normalizedKey] : null;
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
                            // USER MESSAGE = Plain Text (no formatting)
                            if (msg.type === 'user') {
                                messageEl.textContent = msg.text; // Plain text only
                            } 
                            // AI MESSAGE = Markdown → HTML (marked.js preferred, parseMarkdown fallback)
                            else {
                                const htmlContent = typeof marked !== 'undefined'
                                    ? marked.parse(msg.text)
                                    : parseMarkdown(msg.text);
                                messageEl.innerHTML = htmlContent;
                            }
                            
                            // Add action icons below AI messages (but not for images)
                            const isImageMessage = msg.text.includes('image-gen-card');
                            if (msg.type === 'ai' && !isImageMessage) {
                                const actionsDiv = document.createElement('div');
                                actionsDiv.className = 'flex gap-2 mt-2 opacity-70';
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
                                    <button id="tts-btn-${index}" onclick="speakMessage(${index}, this)" class="p-1 hover:bg-gray-200 rounded" title="Speak">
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
                    
                    // Refresh lucide icons
                    if(typeof lucide !== 'undefined') lucide.createIcons();
                    
                    setTimeout(() => {
                        chatOutput.scrollTop = chatOutput.scrollHeight;
                        expandedChatOutput.scrollTop = expandedChatOutput.scrollHeight;
                    }, 0);
                };

                thinklyAiHero.renderChat = renderChat;
                const handleSend = async (inputElement, buttonElement, isPillClick = false, pillText = '') => {
                    const targetInput = isPillClick ? (inputElement || expandedSearchInput || searchInput) : inputElement;
                    const text = isPillClick ? pillText.trim() : (targetInput?.value || '').trim();
                    if (text === '') {
                        console.log('❌ Empty message, not sending');
                        return;
                    }

                    console.log('✅ Sending message:', text);
                    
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

                    const userMessage = text;
                    chatHistory.push({ type: 'user', text: userMessage });
                    chatHistory.push({ type: 'ai', text: 'Thinking...', thinking: true });
                    renderChat();

                    if (!isPillClick && targetInput) {
                        targetInput.value = '';
                        autoResizeTextarea(targetInput);
                    }
                    toggleSendButtons();
                    
                    // CRITICAL: Keep keyboard open on mobile by maintaining focus (only for manual input)
                    if (!isPillClick && targetInput) {
                        const maintainFocus = () => {
                            if (targetInput && document.activeElement !== targetInput) {
                                // Force focus back to input without scrolling
                                targetInput.focus({ preventScroll: true });
                            }
                        };
                        
                        // Apply focus immediately and after render cycles
                        maintainFocus();
                        requestAnimationFrame(() => {
                            maintainFocus();
                            requestAnimationFrame(() => {
                                maintainFocus();
                            });
                        });
                        
                        // Also apply focus after a short delay to catch any late layout changes
                        setTimeout(maintainFocus, 50);
                        setTimeout(maintainFocus, 100);
                    }
                    
                    const iconContainer = buttonElement?.querySelector('.wilSz');
                    if (iconContainer) {
                        iconContainer.classList.add('animate-takeoff');
                        setTimeout(() => iconContainer.classList.remove('animate-takeoff'), 500);
                    }
                    
                    // Check for expanded image generation mode
                    if (window.expandedImageGenerationMode) {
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
                    const pillKey = isPillClick
                        ? (targetInput?.dataset?.key || getPillKey(pillText))
                        : null;
                    const pillResponse = isPillClick ? resolvePillResponse(pillKey, pillText || userMessage) : null;

                    if (pillResponse) {
                        chatHistory.pop(); // Remove "Thinking..."
                        chatHistory.push({ type: 'ai', text: pillResponse });
                        renderChat();
                        // speakText(response); // Disabled: Only speak when speaker icon is clicked
                        return;
                    }
                    
                    // Fetch AI response using Pollinations API
                    try {
                        let aiResponse = await fetchAIResponse(userMessage);
                        chatHistory.pop(); // Remove "Thinking..."
                        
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
                        
                        // Store raw markdown text — renderChat() applies marked.parse() uniformly
                        chatHistory.push({ type: 'ai', text: cleanText });
                        renderChat();
                        
                        // Speak the response - Disabled: Only speak when speaker icon is clicked
                        // speakText(aiResponse);
                    } catch (error) {
                        console.error('AI Error:', error);
                        chatHistory.pop();
                        chatHistory.push({ type: 'ai', text: 'Sorry, I encountered an error. Please try again.' });
                        renderChat();
                    }
                };
                window.handleSend = handleSend;
                
                const autoResizeTextarea = (element) => {
                    element.style.height = 'auto';
                    element.style.height = element.scrollHeight + 'px';
                };

                const toggleSendButtons = () => {
                    const isMainInputFilled = searchInput.value.trim() !== '';
                    const isExpandedInputFilled = expandedSearchInput.value.trim() !== '';
                    
                    sendButton.classList.toggle('disabled', !isMainInputFilled);
                    expandedSendButton.classList.toggle('disabled', !isExpandedInputFilled);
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
                // Quick Pills Click Handler (For Expanded View Only)
                document.querySelectorAll('.ai-pill').forEach(pill => {
                    pill.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const pillText = pill.getAttribute('data-pill') || pill.textContent || '';
                        const pillKey = pill.dataset.key || getPillKey(pillText);

                        if (expandedSearchInput && pillKey) {
                            expandedSearchInput.dataset.key = pillKey;
                            // expandedSearchInput.value = pillText; // Removed per user request
                        }

                        // Hide pills after selection
                        const expandedPills = document.getElementById('expandedQuickPills');
                        if (expandedPills) expandedPills.style.display = 'none';
                        
                        // Trigger send in expanded view
                        handleSend(expandedSearchInput || searchInput, expandedSendButton, true, pillText);
                    });
                });
                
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
                    
                    expandedView.classList.add('visible');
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
                
                // Close button with multiple event types for better compatibility
                if (closeButton) {
                    const closeHandler = (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        
                        console.log('🔴 Close button clicked!');
                        
                        // 📱 ANDROID BACK BUTTON FIX:
                        // If a history state was pushed when Thinkly opened, call history.back().
                        // This fires popstate which lets the popstate listener handle all UI cleanup.
                        // This is the ONLY correct way — avoids orphaned history entries.
                        if (window.thinklyHistoryPushed) {
                            console.log('📱 Navigating back in history (thinklyHistoryPushed=true)...');
                            window.history.back();
                            return; // popstate listener handles the rest
                        }
                        
                        // Fallback: no history state was pushed — close UI directly
                        console.log('📱 No history state found, closing manually...');
                        window.closeThinklyAI();
                    };
                    
                    // Add both click and touchend for better mobile support
                    closeButton.addEventListener('click', closeHandler);
                    closeButton.addEventListener('touchend', closeHandler);
                    
                    // Make sure it's always clickable
                    closeButton.style.pointerEvents = 'auto';
                    closeButton.style.cursor = 'pointer';
                    closeButton.style.touchAction = 'manipulation';
                    
                    console.log('✅ Close button handlers attached');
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
            window.handleExpandedImageGeneration = function() {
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
                                        `<button onclick="window.updateImgSetting('style', '${s}')" class="px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${window.imgGenSettings.style === s ? 'bg-black text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200'}">${s}</button>`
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
                if(input) {
                    input.placeholder = "Describe your image...";
                    input.focus();
                }
            }

            // Helper to toggle the settings modal
            window.toggleImageSettings = function(e) {
                e.stopPropagation(); // Prevent closing immediately
                const dropdown = document.getElementById('expandedImageSettingsDropdown');
                if (dropdown) {
                    dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
                }
            }

            // Helper to update settings and re-render without closing
            window.updateImgSetting = function(key, value) {
                window.imgGenSettings[key] = value;
                renderImageGenChip(); // Re-render to update active states
                // Keep dropdown open
                setTimeout(() => {
                    const dropdown = document.getElementById('expandedImageSettingsDropdown');
                    if(dropdown) dropdown.style.display = 'block';
                }, 0);
            }

            // Helper to close the chip entirely
            window.closeImageChip = function(e) {
                if(e) e.stopPropagation();
                window.expandedImageGenerationMode = false;
                const container = document.getElementById('expandedImageChipsContainer');
                if(container) container.style.display = 'none';
                const input = document.getElementById('expandedSearchInput');
                if(input) input.placeholder = "Ask anything...";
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
            
            window.handleExpandedFileUpload = function() {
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
                        const initialMessage = `Hello! I'm Thinkly, your AI assistant for Nexbook. How can I help you today? <div class="ai-response-pills"><button class="ai-pill" data-key="what-is-nexbook">What is Nexbook?</button><button class="ai-pill" data-key="how-to-buy">How to buy a book?</button><button class="ai-pill" data-key="how-to-sell">How to sell a book?</button><button class="ai-pill" data-key="is-it-safe">Is it safe?</button></div>`;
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
                    if(container) {
                        container.addEventListener('click', (e) => {
                            if (e.target.classList.contains('ai-pill')) {
                                const pillText = e.target.textContent || '';
                                const pillKey = e.target.dataset.key || getPillKey(pillText);
                                const targetInput = expandedSearchInput || searchInput;
                                const targetButton = expandedSendButton || sendButton;

                                if (targetInput && pillKey) {
                                    targetInput.dataset.key = pillKey;
                                }

                                handleSend(targetInput, targetButton, true, pillText);
                            }
                        });
                    }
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
        document.addEventListener('DOMContentLoaded', () => {
            const wrapper = document.getElementById('ai-card-wrapper');
            const innerCard = document.getElementById('ai-card-inner');

            // Detect if device supports touch
            const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (navigator.msMaxTouchPoints > 0);

            if (!isTouchDevice) {
                wrapper.addEventListener('mousemove', (e) => {
                    const rect = wrapper.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const centerX = rect.width / 2;
                    const centerY = rect.height / 2;
                    
                    const rotateX = ((y - centerY) / centerY) * -10; 
                    const rotateY = ((x - centerX) / centerX) * 10;

                    innerCard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
                    innerCard.style.transition = 'none'; 
                });

                wrapper.addEventListener('mouseleave', () => {
                    innerCard.style.transform = `rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
                    innerCard.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)'; 
                });
            } else {
                // Mobile tap interaction
                wrapper.addEventListener('touchstart', () => {
                    innerCard.style.transform = 'scale(0.97)';
                    innerCard.style.transition = 'transform 0.15s ease';
                }, {passive: true});
                
                wrapper.addEventListener('touchend', () => {
                    innerCard.style.transform = 'scale(1)';
                }, {passive: true});
            }
        });
