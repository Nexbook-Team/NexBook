// === Block 20 ===
document.addEventListener('DOMContentLoaded', function () {

    // 🎯 1. BUY BOOKS (Hero Button - Rich Content)
    const buyBooksHero = document.getElementById("buyBooksBtnHero");
    if (buyBooksHero) {
        buyBooksHero.addEventListener("click", (e) => {
            e.preventDefault();
            openFM("Buy Books", `
                    <div class="space-y-6">
                        <div class="text-center">
                            <svg class="w-20 h-20 mx-auto text-black mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                            </svg>
                            <h3 class="text-2xl font-bold mb-2">Buy Used Books</h3>
                            <p class="text-gray-600">Get verified textbooks from seniors at 50% off retail price.</p>
                        </div>
                        
                        <div class="grid gap-4">
                            <div class="p-4 bg-gray-100 rounded-xl">
                                <h4 class="font-bold text-lg mb-2">Browse by Course</h4>
                                <p class="text-sm text-gray-600">Select your degree program to see available books</p>
                                <button class="mt-3 w-full bg-black text-white py-2 px-4 rounded-lg font-semibold hover:bg-gray-800 transition">Browse Courses</button>
                            </div>
                            
                            <div class="p-4 bg-green-50 rounded-xl">
                                <h4 class="font-bold text-lg mb-2">Search by Title</h4>
                                <p class="text-sm text-gray-600">Find specific books by name or author</p>
                                <input type="text" placeholder="Search books..." class="mt-3 w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black">
                            </div>
                        </div>
                        
                        <div class="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
                            <p class="text-sm"><strong>💡 Pro Tip:</strong> Pay only after receiving the book. Free hand-delivery within campus!</p>
                        </div>
                    </div>
                `);
        });
    }

    // 🎯 3. REQUEST BOOK - Using standard modal (requestModal) via line 10516, no fullscreen needed

    // Note: Hamburger buttons (hbPYQ, hbStudyMaterial, etc.) are now handled by HAMBURGER_MAP above

    // 🎯 4. PYQ CARD (If you have a PYQ card on page)
    const pyqCard = document.getElementById("pyqCard");
    if (pyqCard) {
        pyqCard.addEventListener("click", (e) => {
            e.preventDefault();
            openFM("Previous Year Questions (PYQ)", `
                    <div class="space-y-6">
                        <div class="text-center">
                            <h3 class="text-3xl font-bold mb-3">📝 PYQs</h3>
                            <p class="text-lg text-gray-600">Practice with previous year question papers for better exam preparation.</p>
                        </div>
                        
                        <div class="grid md:grid-cols-2 gap-4">
                            <div class="p-6 bg-gray-100 rounded-xl hover:shadow-lg transition cursor-pointer">
                                <h4 class="text-xl font-bold mb-2">📚 Commerce</h4>
                                <p class="text-gray-600 text-sm mb-3">B.Com & M.Com question papers</p>
                                <button class="text-black font-semibold">Browse →</button>
                            </div>
                            
                            <div class="p-6 bg-green-50 rounded-xl hover:shadow-lg transition cursor-pointer">
                                <h4 class="text-xl font-bold mb-2">🎨 Arts</h4>
                                <p class="text-gray-600 text-sm mb-3">B.A. & M.A. question papers</p>
                                <button class="text-green-600 font-semibold">Browse →</button>
                            </div>
                            
                            <div class="p-6 bg-purple-50 rounded-xl hover:shadow-lg transition cursor-pointer">
                                <h4 class="text-xl font-bold mb-2">🔬 Science</h4>
                                <p class="text-gray-600 text-sm mb-3">B.Sc. & M.Sc. question papers</p>
                                <button class="text-purple-600 font-semibold">Browse →</button>
                            </div>
                            
                            <div class="p-6 bg-orange-50 rounded-xl hover:shadow-lg transition cursor-pointer">
                                <h4 class="text-xl font-bold mb-2">💻 Computer Science</h4>
                                <p class="text-gray-600 text-sm mb-3">BCA & MCA question papers</p>
                                <button class="text-orange-600 font-semibold">Browse →</button>
                            </div>
                        </div>
                    </div>
                `);
        });
    }

    console.log('✅ Hero Buttons & Special Cards Connected!');
    console.log('✅ All buttons connected to Fullscreen Modal!');

    // ========================================
    // FREE RESOURCES CARD - Direct Modal Opening (No Scroll)
    // ========================================
    const freeResourceNotesBtn = document.getElementById('freeResourceNotesBtn');
    const freeResourcePYQBtn = document.getElementById('freeResourcePYQBtn');
    const freeResourceAssignmentBtn = document.getElementById('freeResourceAssignmentBtn');
    const freeResourcePracticalsBtn = document.getElementById('freeResourcePracticalsBtn');

    // Notes Button - Direct modal open without scrolling
    if (freeResourceNotesBtn) {
        freeResourceNotesBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Free Resources: Notes clicked - opening modal directly (no scroll)');
            if (typeof openUnifiedModal === 'function') {
                openUnifiedModal('notes');
            }
        });
    }

    // PYQ Button - Direct modal open without scrolling
    if (freeResourcePYQBtn) {
        freeResourcePYQBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Free Resources: PYQ clicked - opening modal directly (no scroll)');
            if (typeof openUnifiedModal === 'function') {
                openUnifiedModal('pyq');
            }
        });
    }

    // Assignment Button - Direct modal open without scrolling
    if (freeResourceAssignmentBtn) {
        freeResourceAssignmentBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Free Resources: Assignment clicked - opening modal directly (no scroll)');
            if (typeof openUnifiedModal === 'function') {
                openUnifiedModal('assignments');
            }
        });
    }

    // Practicals Button - Direct modal open without scrolling
    if (freeResourcePracticalsBtn) {
        freeResourcePracticalsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Free Resources: Practicals clicked - opening modal directly (no scroll)');
            if (typeof openUnifiedModal === 'function') {
                openUnifiedModal('practicals');
            }
        });
    }

    // PG Button - Redirect to exstays
    const pgComingSoonBtn = document.getElementById('pgComingSoonBtn');
    if (pgComingSoonBtn) {
        pgComingSoonBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.location.href = 'https://pg.nexbookai.com';
        });
    }

    console.log('✅ Free Resources Card Connected! Direct modal opening (NO SCROLL) enabled.');
});

// === Block 21 ===
document.addEventListener('DOMContentLoaded', () => {
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const closeMenuBtn = document.getElementById('closeMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    const menuOverlay = document.getElementById('menu-overlay');
    const body = document.body;

    // Accordion elements
    const groupToggleBtn = document.getElementById('group-toggle-btn');
    const groupSubmenu = document.getElementById('groupDrop');
    const groupChevron = document.getElementById('group-chevron');
    const studyToggleBtn = document.getElementById('study-toggle-btn');
    const studySubmenu = document.getElementById('studyDrop');
    const studyChevron = document.getElementById('study-chevron');
    const studentToggleBtn = document.getElementById('student-toggle-btn');
    const studentSubmenu = document.getElementById('studentDrop');
    const studentChevron = document.getElementById('student-chevron');

    // Open Menu Function
    function openMenu() {
        mobileMenu.classList.remove('hidden');
        mobileMenu.classList.remove('translate-x-full');
        mobileMenu.classList.add('translate-x-0');
        menuOverlay.classList.remove('hidden');
        body.classList.add('overflow-hidden');
        if (hamburgerBtn) hamburgerBtn.classList.add('active');
    }

    // Close Menu Function
    function closeMenu() {
        mobileMenu.classList.add('translate-x-full');
        mobileMenu.classList.remove('translate-x-0');
        setTimeout(() => {
            if (mobileMenu.classList.contains('translate-x-full')) {
                mobileMenu.classList.add('hidden');
            }
        }, 300);
        menuOverlay.classList.add('hidden');
        body.classList.remove('overflow-hidden');
        if (hamburgerBtn) hamburgerBtn.classList.remove('active');
    }

    // Hamburger button toggle
    function nexToggleMenu() {
        if (!mobileMenu) return;
        const isMenuOpen = !mobileMenu.classList.contains('translate-x-full');
        if (isMenuOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    }
    window.nexToggleMenu = nexToggleMenu;

    if (hamburgerBtn) {
        hamburgerBtn.addEventListener('click', nexToggleMenu);
    }

    // Close button inside menu
    if (closeMenuBtn) {
        closeMenuBtn.addEventListener('click', () => {
            closeMenu();
            if (hamburgerBtn) hamburgerBtn.classList.remove('active'); // Remove X icon when closing
        });
    }

    // Close when clicking overlay
    if (menuOverlay) {
        menuOverlay.addEventListener('click', () => {
            closeMenu();
            if (hamburgerBtn) hamburgerBtn.classList.remove('active'); // Remove X icon when closing
        });
    }

    // Accordion: Join Groups
    if (groupToggleBtn && groupSubmenu && groupChevron) {
        groupToggleBtn.addEventListener('click', () => {
            const isHidden = groupSubmenu.classList.contains('max-h-0');
            if (isHidden) {
                groupSubmenu.classList.remove('max-h-0');
                groupSubmenu.classList.add('max-h-48');
                groupChevron.classList.add('rotate-180');
            } else {
                groupSubmenu.classList.add('max-h-0');
                groupSubmenu.classList.remove('max-h-48');
                groupChevron.classList.remove('rotate-180');
            }
        });
    }

    // Accordion: Study Material
    if (studyToggleBtn && studySubmenu && studyChevron) {
        studyToggleBtn.addEventListener('click', () => {
            const isHidden = studySubmenu.classList.contains('max-h-0');
            if (isHidden) {
                studySubmenu.classList.remove('max-h-0');
                studySubmenu.classList.add('max-h-96');
                studyChevron.classList.add('rotate-180');
            } else {
                studySubmenu.classList.add('max-h-0');
                studySubmenu.classList.remove('max-h-96');
                studyChevron.classList.remove('rotate-180');
            }
        });
    }

    // Accordion: Student Corner
    if (studentToggleBtn && studentSubmenu && studentChevron) {
        studentToggleBtn.addEventListener('click', () => {
            const isHidden = studentSubmenu.classList.contains('max-h-0');
            if (isHidden) {
                studentSubmenu.classList.remove('max-h-0');
                studentSubmenu.classList.add('max-h-60');
                studentChevron.classList.add('rotate-180');
            } else {
                studentSubmenu.classList.add('max-h-0');
                studentSubmenu.classList.remove('max-h-60');
                studentChevron.classList.remove('rotate-180');
            }
        });
    }

    // Initialize Lucide Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // ========================================
    // MENU ITEM CLICK HANDLERS - Auto close menu and navigate
    // ========================================

    // Close menu on any menu item click (except accordions)
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', () => {
            setTimeout(closeMenu, 100); // Small delay for smooth UX
        });
    });

    // My Orders - Open Profile Modal with My Orders tab
    const menuMyOrders = document.getElementById('menuMyOrders');
    if (menuMyOrders) {
        menuMyOrders.addEventListener('click', (e) => {
            e.preventDefault();
            // Open profile dashboard modal using ModalManager
            if (typeof ModalManager !== 'undefined') {
                ModalManager.open('profileDashboardModal');
                // Wait for modal to open, then click My Orders tab
                setTimeout(() => {
                    const myOrdersBtn = document.getElementById('dashboardMyOrdersBtn');
                    if (myOrdersBtn) myOrdersBtn.click();
                }, 300);
            }
        });
    }

    // My Backpack - Open Profile Modal with My Backpack tab
    const menuBackpack = document.getElementById('menuBackpack');
    if (menuBackpack) {
        menuBackpack.addEventListener('click', (e) => {
            e.preventDefault();
            // Open profile dashboard modal using ModalManager
            if (typeof ModalManager !== 'undefined') {
                ModalManager.open('profileDashboardModal');
                // Wait for modal to open, then click My Backpack tab
                setTimeout(() => {
                    const myBackpackBtn = document.getElementById('dashboardMyBackpackBtn');
                    if (myBackpackBtn) myBackpackBtn.click();
                }, 300);
            }
        });
    }

    // Request a Book - Open Request Book Modal
    const menuRequestBook = document.getElementById('menuRequestBook');
    if (menuRequestBook) {
        menuRequestBook.addEventListener('click', (e) => {
            e.preventDefault();
            closeMenu();
            if (typeof window.openRequestBookModal === 'function') {
                window.openRequestBookModal();
            } else if (typeof ModalManager !== 'undefined') {
                ModalManager.open('requestModal');
            }
        });
    }

    // Sell Books - Open Sell Book Modal
    const menuSellBook = document.getElementById('menuSellBook');
    if (menuSellBook) {
        menuSellBook.addEventListener('click', (e) => {
            e.preventDefault();
            closeMenu();
            if (typeof ModalManager !== 'undefined') {
                ModalManager.open('sellBookModal');
            } else {
                document.getElementById('sellBookBtnHero')?.click();
            }
        });
    }

    // AcademyX - Close menu when navigating (prevents overlay stuck)
    const menuAcademyX = document.querySelector('#mobileMenu a[href="#academy-x"]');
    if (menuAcademyX) {
        menuAcademyX.addEventListener('click', () => {
            closeMenu();
        });
    }

    // College Essentials - Open coat.html
    const menuCollegeEssentials = document.getElementById('menuCollegeEssentials');
    if (menuCollegeEssentials) {
        menuCollegeEssentials.addEventListener('click', (e) => {
            e.preventDefault();
            closeMenu();
            window.location.href = 'coat.html';
        });
    }

    // Student Corner sub-items (Time Table, Notification, Result) - close menu
    document.querySelectorAll('#studentDrop a[href="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            closeMenu();
        });
    });

    // Study Material Items - Open unified modal with program list
    document.querySelectorAll('.study-material-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.getAttribute('data-section');

            // Open unified modal with the program list (like clicking the card button)
            if (section === 'pyq') {
                const pyqBtn = document.getElementById('pyqBtn');
                if (pyqBtn) pyqBtn.click();
            } else if (section === 'notes') {
                const notesBtn = document.getElementById('notesBtn');
                if (notesBtn) notesBtn.click();
            } else if (section === 'assignment') {
                const assignmentsBtn = document.getElementById('assignmentsBtn');
                if (assignmentsBtn) assignmentsBtn.click();
            } else if (section === 'practical') {
                const practicalsBtn = document.getElementById('practicalsBtn');
                if (practicalsBtn) practicalsBtn.click();
            } else if (section === 'syllabus') {
                const syllabusBtn = document.getElementById('syllabusBtn');
                if (syllabusBtn) syllabusBtn.click();
            }
        });
    });

    // Join Our Team - Open Join Us Modal
    const menuJoinTeam = document.getElementById('menuJoinTeam');
    if (menuJoinTeam) {
        menuJoinTeam.addEventListener('click', (e) => {
            e.preventDefault();
            closeMenu(); // Close hamburger menu
            ModalManager.open('joinUsModal');
        });
    }

    // Thinkly AI - Open Fullscreen Thinkly AI (same as emo button)
    const menuThinklyAI = document.getElementById('menuThinklyAI');
    if (menuThinklyAI) {
        menuThinklyAI.addEventListener('click', (e) => {
            e.preventDefault();
            closeMenu();
            if (typeof window.openThinklyChat === 'function') {
                window.openThinklyChat();
            } else {
                document.getElementById('emoBot')?.click();
            }
        });
    }

    console.log('✅ Hamburger Menu Connected!');
    console.log('✅ All Menu Items Linked & Auto-Close Enabled!');
});

// === Block 22 ===
document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMENTS ---
    const hero = document.getElementById('thinkly-ai-hero');
    const expandedView = document.getElementById('expandedView');
    const sidebar = document.getElementById('thinklySidebar');
    const sidebarOverlay = document.getElementById('thinklySidebarOverlay');
    const mobileNav = document.getElementById('mobile-nav');

    // Thinkly must always start closed. Opening is reserved for an explicit
    // user action (button/tap); never restore an open chat from page state.
    if (expandedView) {
        expandedView.classList.remove('visible');
        expandedView.style.display = 'none';
        expandedView.style.opacity = '0';
        expandedView.style.pointerEvents = 'none';
    }
    if (hero) {
        hero.classList.remove('active-mode', 'skip-home');
        hero.style.display = 'none';
        hero.style.opacity = '0';
        hero.style.visibility = 'hidden';
        hero.style.pointerEvents = 'none';
    }

    // --- 1. OPEN CHAT ---
    function openChat() {
        console.log("🚀 Opening Chat...");

        // Ensure core handlers are present even if initialization was skipped
        if (typeof window.handleSend !== 'function') {
            try { initializeThinklyAiChat(); } catch (err) { console.error('Thinkly init failed:', err); }
        }
        if (!Array.isArray(window.chatHistory)) {
            window.chatHistory = [];
        }

        // Bind expanded send defensively
        const bindExpandedSend = () => {
            const btn = document.getElementById('expandedSendButton');
            const input = document.getElementById('expandedSearchInput');
            if (!btn || !input) return;
            const fireSend = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (typeof window.handleSend === 'function') {
                    window.handleSend(input, btn);
                }
            };
            btn.onclick = fireSend;
            btn.addEventListener('touchend', fireSend, { passive: false });
        };
        bindExpandedSend();

        // Preload Marked.js for AI response rendering
        loadMarked().catch(err => console.warn('Marked.js preload failed:', err));

        // Save scroll position
        const scrollY = window.scrollY;
        window.thinklyScrollPosition = scrollY;

        if (hero) {
            // Also show the parent <section> which has display:none by default
            const heroSection = hero.closest('section');
            if (heroSection) heroSection.style.display = 'block';
            hero.style.display = 'block';
            hero.style.opacity = '1';
            hero.style.visibility = 'visible';
            hero.style.pointerEvents = 'auto';
            hero.classList.add('active-mode');
        }
        if (expandedView) {
            expandedView.style.display = 'flex'; // ✅ Reset display in case it was hidden by closeChat()
            expandedView.classList.add("visible"); expandedView.style.display = "flex"; expandedView.style.pointerEvents = "auto"; expandedView.style.opacity = "1"; expandedView.style.transform = "none";

            // 📱 CRITICAL: Push history state for back button
            if (!window.thinklyHistoryPushed) {
                history.pushState({ thinklyExpanded: true }, '', window.location.href);
                window.thinklyHistoryPushed = true;
                console.log('📱 [Back Button] History state pushed for Thinkly AI');
            }

            // Lock body scroll — no position:fixed (prevents keyboard jump on Android)
            document.documentElement.style.overflow = 'hidden';
            document.body.style.overflow = 'hidden';
        }
        if (mobileNav) mobileNav.style.display = 'none';
    }
    // Expose openChat globally so mobileThinklyBtn (in window.startApp scope) can use it
    window.openThinklyChat = openChat;

    // --- 2. CLOSE CHAT ---
    function closeChat() {
        console.log("❌ Closing Chat...");

        // ✅ FIX: Properly hide expanded view with animation
        if (expandedView) {
            // Remove visible class first
            expandedView.classList.remove("visible"); expandedView.style.display = "none"; expandedView.style.pointerEvents = "none"; expandedView.style.opacity = "0";

            // Force hide with multiple methods
            expandedView.style.opacity = '0';
            expandedView.style.transform = 'scale(0.95)';
            expandedView.style.pointerEvents = 'none';

            // After animation, completely hide it
            setTimeout(() => {
                expandedView.style.display = 'none';
            }, 300);

            // 📱 CRITICAL: Reset history flag
            window.thinklyHistoryPushed = false;

            // ✅ Restore scroll
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
            document.body.style.overflowY = 'auto';
            document.documentElement.style.removeProperty('--thinkly-visible-height');
            const savedScroll = window.thinklyScrollPosition || 0;
            window.scrollTo(0, savedScroll);
        }

        if (hero) {
            // 🔥 NOTES APP BEHAVIOR: Show home bar instead of reload
            hero.classList.remove('skip-home');
            hero.classList.remove('active-mode'); // ✅ Remove fullscreen mode
            hero.style.height = 'auto'; // ✅ Reset height for mobile
            hero.style.opacity = '0';
            hero.style.visibility = 'hidden';
            hero.style.pointerEvents = 'none';
            hero.style.display = 'none';
            // Also hide the parent section
            const heroSection = hero.closest('section');
            if (heroSection) heroSection.style.display = 'none';
        }

        // Sidebar bhi band karein agar khula ho
        if (sidebar) {
            sidebar.style.transform = 'translateX(-100%)';
        }
        if (sidebarOverlay) sidebarOverlay.classList.remove('visible');

        // Remove modal-open class from body
        document.body.classList.remove('modal-open');
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        document.body.style.overflowY = 'auto';
        document.documentElement.style.removeProperty('--thinkly-visible-height');

        if (mobileNav) mobileNav.style.display = '';

        console.log("✅ Chat closed successfully!");
    }

    window.closeThinklyChat = closeChat;

    // --- 2B. GUARANTEE EXPANDED SEND WORKS ---
    // Some devices were missing the send dispatch. Wire a direct fallback to window.handleSend.
    function ensureExpandedSendWorks() {
        const btn = document.getElementById('expandedSendButton');
        const input = document.getElementById('expandedSearchInput');
        if (!btn || !input || btn.dataset.wired === 'true') return;

        const triggerSend = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.handleSend === 'function') {
                window.handleSend(input, btn);
            }
        };

        btn.addEventListener('click', triggerSend);
        btn.addEventListener('touchend', triggerSend, { passive: false });
        btn.dataset.wired = 'true';
    }

    ensureExpandedSendWorks();

    // --- 3. TOGGLE SIDEBAR ---
    function toggleSidebar() {
        console.log("🍔 Toggling Sidebar...");
        if (sidebar && sidebarOverlay) {
            const isOpen = sidebar.style.transform === 'translateX(0px)';
            if (isOpen) {
                sidebar.style.transform = 'translateX(-100%)';
                sidebarOverlay.classList.remove('visible');
            } else {
                sidebar.style.transform = 'translateX(0px)';
                sidebarOverlay.classList.add('visible');
            }
        }
    }

    // --- 4. GLOBAL CLICK CONTROLLER (The Fix) ---
    // 'true' parameter ensures we catch the click BEFORE anything else blocks it
    document.addEventListener('click', (e) => {

        // A. Check for CLOSE Button
        const closeBtn = e.target.closest('#closeButton');
        if (closeBtn) {
            e.preventDefault(); e.stopPropagation();
            closeChat();
            return;
        }

        // B. Check for MENU Button
        const menuBtn = e.target.closest('#thinklyMenuButton');
        if (menuBtn) {
            e.preventDefault(); e.stopPropagation();
            toggleSidebar();
            return;
        }

        // C. Check for EXPAND or EMO Button
        const expandBtn = e.target.closest('#expandButton');
        const emoBot = e.target.closest('#emoBot');
        if (expandBtn || emoBot) {
            e.preventDefault(); e.stopPropagation();
            // ✅ Use openChat() so history state is properly pushed for Android back button
            openChat();
            return;
        }

        // D. Check for Sidebar Close/Overlay
        const sidebarClose = e.target.closest('#closeThinklySidebarBtn');
        const overlay = e.target.closest('#thinklySidebarOverlay');
        if (sidebarClose || overlay) {
            e.preventDefault(); e.stopPropagation();
            // Close sidebar
            if (sidebar) sidebar.style.transform = 'translateX(-100%)';
            if (sidebarOverlay) sidebarOverlay.classList.remove('visible');
            // Close all chat dropdown menus
            document.querySelectorAll('[id^="chatMenu-"]').forEach(menu => {
                menu.classList.add('hidden');
            });
            return;
        }

    }, true); // <--- This 'true' is the magic fix (Capture Phase)

    // --- 5. ANDROID BACK BUTTON HANDLER ---
    window.addEventListener('popstate', (e) => {
        if (window.__thinklyAnalyzerSheetOpen || window.__thinklyAnalyzerSheet?.isOpen?.()) {
            e.preventDefault();
            e.stopImmediatePropagation();
            window.__thinklyAnalyzerSheet.close({ fromHistory: true });
            return;
        }

        // If the Thinkly AI sidebar panel is open, close it first (back = close sidebar)
        if (sidebar && sidebar.style.transform === 'translateX(0px)') {
            console.log('📱 [Back Button] Closing Thinkly sidebar');
            // Re-push so the next back press closes the chat itself
            history.pushState({ thinklyExpanded: true }, '', window.location.href);
            sidebar.style.transform = 'translateX(-100%)';
            if (sidebarOverlay) sidebarOverlay.classList.remove('visible');
            return;
        }

        // If Thinkly AI expanded chat is open, close it (back = close chat)
        if (expandedView && expandedView.classList.contains('visible')) {
            console.log('📱 [Back Button] Closing Thinkly AI chat');
            closeChat();
            return;
        }

        // Otherwise, let the browser handle normal back navigation
        console.log('📱 [Back Button] Normal navigation (Thinkly not open)');
    });

    // --- INITIALIZE CHAT HISTORY ---
    // FIX: Do NOT restore old chat - always start fresh
    // Old chat history is only shown in sidebar, not auto-loaded
    if (typeof window.renderThinklyHistory === 'function') {
        window.renderThinklyHistory();
    }
});
