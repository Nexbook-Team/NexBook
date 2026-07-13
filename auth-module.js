// Extracted from index.html – auth-module.js
        // --- 1. FIREBASE SERVICES (MODULE SCOPE) ---
        // The `db` object is already initialized in the global scope.
        // We just need references to other services like auth and storage here.
        const auth = firebase.auth();
        window.currentUser = null; // Make currentUser globally accessible
        let currentUser = null;
        let storage;
        try {
            // eslint-disable-next-line no-undef
            storage = firebase.storage();
            console.log("Firebase Storage service accessed in module scope.");
        } catch (error) {
            console.error("Firebase Storage service error:", error);
        }


        // --- 2. UTILITY FUNCTIONS ---
        function getFormData(form) {
            const formData = new FormData(form);
            const data = {};
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }
            return data;
        }

        function triggerConfetti() {
            // Lazy-load confetti library, then fire
            loadConfetti().then(() => {
                const duration = 3 * 1000;
                const animationEnd = Date.now() + duration;
                const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 10001 };

                function randomInRange(min, max) {
                    return Math.random() * (max - min) + min;
                }

                const interval = setInterval(function() {
                    const timeLeft = animationEnd - Date.now();
                    if (timeLeft <= 0) return clearInterval(interval);
                    const particleCount = 50 * (timeLeft / duration);
                    confetti(Object.assign({}, defaults, {
                        particleCount,
                        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
                    }));
                    confetti(Object.assign({}, defaults, {
                        particleCount,
                        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
                    }));
                }, 250);
            }).catch(err => console.warn('Confetti load failed:', err));
        }

        function showSuccessModal(title, productName, message) {
            // Use the dedicated success modal
            const modal = document.getElementById('successModal');
            const titleEl = document.getElementById('successTitle');
            const productEl = document.getElementById('successProductName');
            const messageEl = document.getElementById('successMessage');
            const continueBtn = document.getElementById('successContinueBtn');
            
            // Update modal content
            titleEl.textContent = title;
            productEl.textContent = `Product: ${productName}`;
            messageEl.textContent = message;
            
            // Show modal with animation
            modal.classList.add('show');
            
            // Ensure body doesn't scroll
            document.body.style.overflow = 'hidden';
            
            // Trigger confetti after a short delay
            setTimeout(triggerConfetti, 300);
            
            // Close modal handler
            const closeModal = () => {
                modal.classList.remove('show');
                closeModalWithRestore(); // Apple-style restore
                
                // Reset any forms
                resetAllForms();
                
                // Ensure all other modals are properly closed
                closeAllModals();
            };
            
            continueBtn.onclick = closeModal;
            
            // Close on backdrop click
            modal.onclick = (e) => {
                if (e.target === modal) {
                    closeModal();
                }
            };
            
            // Auto close after 15 seconds
            setTimeout(() => {
                if (modal.classList.contains('show')) {
                    closeModal();
                }
            }, 15000);
        }
        
        function closeAllModals() {
            // Close all possible modals to prevent screen freeze
            const modalSelectors = [
                '#authModal', '#backpackCheckoutModal',
                    '#cancelOrderModal', // NEW
                    '#confirmActionModal', // NEW
                '#checkoutModal', '#sellBookModal', '#freeBookModal', 
                '#requestModal', '#aiModal', '#studyMaterialModal',
                '#pickupBuddyModal'
            ];
            
            modalSelectors.forEach(selector => {
                const modal = document.querySelector(selector);
                if (modal) {
                    modal.classList.add('hidden', 'opacity-0', 'pointer-events-none');
                    modal.classList.remove('show', 'visible', 'opacity-100', 'pointer-events-auto');
                }
            });
            
            // Remove modal-open class from body
            document.body.classList.remove('modal-open');
        }
        
        function resetAllForms() {
            // Reset all forms to empty state
            const forms = document.querySelectorAll('form');
            forms.forEach(form => {
                if (form.id) {
                    form.reset();
                }
            });
        }

        async function saveToFirestore(collection, data) {
            if (!db) {
                console.warn("Firebase not configured - simulating save:", { collection, data });
                await new Promise(resolve => setTimeout(resolve, 1000));
                return { id: 'demo_' + Date.now() };
            }

            // Auth guard — mirror Firestore rules: these collections require login
            const AUTH_REQUIRED = ['orders','listings','backpacks','requests','applications','feedback','reports','free_books_log','freeBooks'];
            if (AUTH_REQUIRED.includes(collection) && !currentUser) {
                const err = new Error('Please log in to complete this action.');
                err.code = 'auth/not-logged-in';
                throw err;
            }
            
            try {
                const timestampField = collection === 'backpacks' ? 'timestamp' : 'createdAt';
                const docData = {
                    ...data,
                    ownerUid: currentUser ? currentUser.uid : null,
                    userName: currentUser ? (currentUser.displayName || currentUser.email) : 'Anonymous',
                    userEmail: currentUser ? currentUser.email : null,
                };
                docData[timestampField] = firebase.firestore.FieldValue.serverTimestamp();

                const docRef = await db.collection(collection).add(docData);
                console.log(`✅ Saved to ${collection}:`, docRef.id);
                return docRef;
            } catch (error) {
                if (error.code === 'permission-denied') {
                    console.error(`❌ Firestore permission denied for ${collection}. Check: 1) Auth state, 2) ownerUid field, 3) collection name in rules.`);
                }
                console.error(`Error saving to ${collection}:`, error);
                throw error;
            }
        }

        // --- 4. VALIDATION FUNCTIONS ---
        function validateFullName(name) {
            return name.trim().split(/\s+/).length > 1;
        }

        function validatePhoneNumber(phone) {
            return /^\d{10}$/.test(phone.trim());
        }

        function validateBookTitle(title) {
            return title.trim().split(/\s+/).length >= 3;
        }

        function validateAuthor(author) {
            return author.trim().split(/\s+/).length >= 3;
        }

        function validatePrice(price) {
            const numericPrice = Number(price);
            return !isNaN(numericPrice) && numericPrice > 9;
        }

        // --- Join Us Form Handler ---
        async function handleJoinUsSubmit(event) { // Renamed from ascd.html
            event.preventDefault();
            if (!currentUser) {
                showToast('Please log in to submit an application.', true);
                return;
            }

            const form = event.target;
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            setButtonLoading(submitBtn, true, originalText);

            try {
                const formDataObject = getFormData(form);
                const resumeFile = formDataObject.resume;

                // If a resume file is selected, upload it first.
                if (resumeFile && resumeFile.size > 0) {
                    if (!storage) {
                        throw new Error("Firebase Storage is not initialized.");
                    }
                    // Create a storage reference
                    const storageRef = storage.ref();
                    const filePath = `resumes/${currentUser.uid}/${Date.now()}_${resumeFile.name}`;
                    const fileRef = storageRef.child(filePath);

                    // Upload the file
                    const uploadTask = await fileRef.put(resumeFile);

                    // Get the download URL
                    const downloadURL = await uploadTask.ref.getDownloadURL();

                    // Add the URL to our form data object
                    formDataObject.resumeUrl = downloadURL;
                }

                // Remove the file object before saving to Firestore
                delete formDataObject.resume;

                // Now, save the data (with the URL instead of the file) to Firestore
                await saveToFirestore('applications', formDataObject);

                ModalManager.close('joinUsModal'); // Close the specific modal
                showSuccessModal(
                    'Application Submitted!',
                    'Thank you for your interest',
                    'We have received your application and will get back to you soon.'
                );
                form.reset();
            } catch (error) {
                console.error('Join Us submission error:', error);
                showToast(`Application failed: ${error.message}`, true);
            } finally {
                setButtonLoading(submitBtn, false, originalText);
            }
        }
        
        // --- 4. ENHANCED FORM SUBMISSION HANDLERS ---
        document.addEventListener('DOMContentLoaded', function() {
            
            // Handle form submissions with event delegation
            document.body.addEventListener('submit', async function(event) {
                console.log('Form submission detected:', event.target.id);

                if (event.target.id === 'joinUsForm') {
                    await handleJoinUsSubmit(event);
                    return;
                }

                // Auth Form Handler
                if (event.target.id === 'authForm') {
                    event.preventDefault();
                    console.log('Processing auth form');
                    
                    const form = event.target;
                    const email = form.email.value;
                    const password = form.password.value;
                    const isRegister = form.querySelector('button[type="submit"]').textContent.includes('Register');
                    const submitBtn = form.querySelector('button[type="submit"]');
                    const originalText = submitBtn.textContent;
                    
                    // Disable button and show loading
                    setButtonLoading(submitBtn, true, originalText);
                    
                    try {
                        if (isRegister) {
                            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                            showToast('🎉 Registration successful! Welcome to Nexbook!');
                            console.log('User registered:', userCredential.user.email);
                            // Modal will auto-close via onAuthStateChanged
                        } else {
                            const userCredential = await auth.signInWithEmailAndPassword(email, password);
                            showToast('✅ Login successful! Welcome back!');
                            console.log('User logged in:', userCredential.user.email);
                            // Modal will auto-close via onAuthStateChanged
                        }
                    } catch (error) {
                        console.error('Auth error:', error);
                        let errorMessage = error.message;
                        
                        // Provide user-friendly error messages
                        if (error.code === 'auth/email-already-in-use') {
                            errorMessage = 'This email is already registered. Please login instead.';
                        } else if (error.code === 'auth/weak-password') {
                            errorMessage = 'Password should be at least 6 characters long.';
                        } else if (error.code === 'auth/invalid-email') {
                            errorMessage = 'Please enter a valid email address.';
                        } else if (error.code === 'auth/user-not-found') {
                            errorMessage = 'No account found with this email. Please register first.';
                        } else if (error.code === 'auth/wrong-password') {
                            errorMessage = 'Incorrect password. Please try again.';
                        }
                        
                        showToast(errorMessage, true);
                        setButtonLoading(submitBtn, false, originalText);
                    }
                    return;
                }
                
                if (!currentUser && event.target.id !== 'authForm') {
                    event.preventDefault();
                    showToast('Please log in to perform this action.', true);
                    return;
                }
                
                // Checkout Form Handler
                if (event.target.id === 'checkoutForm') {
                    event.preventDefault();
                    
                    // Trigger the specific Out of Stock message for Books
                    showSuccessModal(
                        "Out of Stock",
                        "Book Unavailable",
                        "Thank you for your interest! We apologize, but this book is currently out of stock. We are working to restock it soon. Please wait and check back. Thank you for your patience!"
                    );
                    
                    // Close the checkout modal
                    ModalManager.close('checkoutModal');
                    return; // Stop execution so no data is sent to Firebase
                }
                
                // Sell Item Form Handler
                else if (event.target.id === 'sellItemForm') {
                    event.preventDefault();
                    console.log('Processing sell item form');
                    
                    const form = event.target;
                    const submitBtn = form.querySelector('button[type="submit"]');
                    const originalText = submitBtn.textContent;
                    
                    try {
                        setButtonLoading(submitBtn, true, originalText);
                        const formData = getFormData(form);

                        // --- Form Validation ---
                        if (!validateFullName(formData.sellerName)) {
                            showToast('Validation Error: Full Name must contain more than 1 word.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        if (!validatePhoneNumber(formData.sellerPhone)) {
                            showToast('Validation Error: Phone Number must be exactly 10 digits.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        if (formData.bookTitle && !validateBookTitle(formData.bookTitle)) {
                            showToast('Validation Error: Book Title must contain at least 3 words.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        if (formData.author && !validateAuthor(formData.author)) {
                            showToast('Validation Error: Author must contain at least 3 words.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        if (formData.price && !validatePrice(formData.price)) {
                            showToast('Validation Error: Selling Price must be a number greater than 9.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        // --- End Validation ---
                        
                        // Get item type
                        const itemSummary = form.querySelector('.bg-gray-50 h4, .bg-blue-50 h4');
                        const itemType = itemSummary?.textContent || formData.bookTitle || 'Item';
                        
                        // B. Specific Logging Rules
                        let transactionType = 'paid sell book'; // Default
                        if (itemType.toLowerCase().includes('blazer')) {
                            transactionType = 'sell blazer';
                        } else if (itemType.toLowerCase().includes('lab coat')) {
                            transactionType = 'sell lab coat';
                        }

                        // C. Pickup Buddy Support
                        const pickupBuddyCheckbox = form.querySelector('input[name="pickupBuddy"]');
                        const pickupBuddySupport = pickupBuddyCheckbox ? pickupBuddyCheckbox.checked : false;

                        const listingData = {
                            transactionType: transactionType,
                            itemType: itemType,
                            bookTitle: formData.bookTitle || null,
                            author: formData.author || null,
                            sellerName: formData.sellerName,
                            sellerPhone: formData.sellerPhone,
                            sellerEmail: formData.sellerEmail,
                            condition: formData.condition || 'Used',
                            price: parseFloat(formData.price) || 0,
                            quantity: parseInt(formData.quantity) || 1,
                            pickupLocation: formData.pickupLocation,
                            status: 'Available',
                            pickupBuddySupport: pickupBuddySupport
                            // ownerUid & createdAt added automatically by saveToFirestore
                        };

                        await saveToFirestore('listings', listingData);
                        
                        // Close existing modal first
                        closeAllModals();
                        
                        // Show success modal
                        showSuccessModal(
                            'Item Listed!',
                            itemType,
                            'Your item has been listed for sale successfully.'
                        );
                        
                    } catch (error) {
                        console.error('Sell item error:', error);
                        closeAllModals(); // Ensure modals are closed on error
                        showToast('Listing submission failed. Please try again.', true);
                    } finally {
                        setButtonLoading(submitBtn, false, originalText);
                    }
                }
                
                // Free Book Form Handler
                else if (event.target.id === 'freeBookForm') {
                    event.preventDefault();
                    console.log('Processing free book form');
                    
                    const form = event.target;
                    const submitBtn = form.querySelector('button[type="submit"]');
                    const originalText = submitBtn.textContent;
                    
                    try {
                        setButtonLoading(submitBtn, true, originalText);
                        const formData = getFormData(form);

                        // --- Form Validation ---
                        if (!validateFullName(formData.fullName)) {
                            showToast('Validation Error: Full Name must contain more than 1 word.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        if (!validatePhoneNumber(formData.phone)) {
                            showToast('Validation Error: Phone Number must be exactly 10 digits.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return; // Stop submission
                        }
                        // --- End Validation ---
                        
                        // Determine action type
                        const modalTitle = form.closest('.bg-white')?.querySelector('h2')?.textContent || '';
                        let actionType, transactionType, collection;

                        if (modalTitle.includes('Grab')) {
                            actionType = 'Claim';
                            transactionType = 'free buy book';
                            collection = 'orders';
                        } else if (modalTitle.includes('Give')) {
                            actionType = 'Give';
                            transactionType = 'free sell book';
                            collection = 'listings';
                        } else if (modalTitle.includes('Swap')) {
                            actionType = 'Swap';
                            transactionType = 'free swap book';
                            collection = 'listings';
                        }
                        
                        const bookTitle = formData.bookTitle || form.querySelector('.bg-gray-50 h4')?.textContent || 'Unknown Book';
                        
                        const pickupBuddySupport = formData.pickupBuddy === 'on';

                        const freeBookData = {
                            transactionType: transactionType,
                            actionType: actionType,
                            bookTitle: bookTitle,
                            author: formData.author || form.querySelector('.bg-gray-50 p')?.textContent?.replace('by ', '') || '',
                            userName: formData.fullName,
                            rollNo: formData.rollNo,
                            userPhone: formData.phone,
                            userEmail: formData.email,
                            imageUrl: formData.imageUrl || null,
                            pickupLocation: formData.pickupLocation,
                            pickupDate: formData.pickupDate || null,
                            pickupTime: formData.pickupTime || null,
                            bookCondition: formData.condition || null,
                            pickupBuddySupport: pickupBuddySupport,
                            status: 'Pending'
                            // ownerUid & createdAt added automatically by saveToFirestore
                        };

                        await saveToFirestore(collection, freeBookData);
                        
                        // 🔥 If claiming a Firestore book, update its claimed status
                        if (actionType === 'Claim') {
                            const bookIdInput = form.querySelector('input[name="bookId"]');
                            const bookId = bookIdInput ? bookIdInput.value : null;
                            
                            if (bookId) {
                                // Check if it's a Firestore book (starts with something other than 'fb')
                                const firestoreBook = firestoreFreeBooks.find(b => b.id === bookId);
                                if (firestoreBook) {
                                    try {
                                        await db.collection('freeBooks').doc(bookId).update({
                                            claimed: true,
                                            claimedBy: currentUser ? currentUser.uid : null,
                                            claimedAt: firebase.firestore.FieldValue.serverTimestamp()
                                        });
                                        console.log(`✅ Marked Firestore book ${bookId} as claimed`);
                                    } catch (err) {
                                        console.error('❌ Error updating book claimed status:', err);
                                    }
                                } else {
                                    // It's a hardcoded book - just update local state
                                    const localBook = freeBooksAvailable.find(b => b.id === bookId);
                                    if (localBook) {
                                        localBook.claimed = true;
                                        console.log(`✅ Marked local book ${bookId} as claimed`);
                                    }
                                }
                            }
                        }
                        
                        // Close existing modal first
                        closeAllModals();
                        
                        // Show success modal
                        showSuccessModal(
                            `${actionType} Request Submitted!`,
                            bookTitle,
                            `Your ${actionType.toLowerCase()} request has been submitted successfully.`
                        );
                        
                    } catch (error) {
                        console.error('Free book error:', error);
                        closeAllModals(); // Ensure modals are closed on error
                        showToast('Request submission failed. Please try again.', true);
                    } finally {
                        setButtonLoading(submitBtn, false, originalText);
                    }
                }

                // Feedback Form Handler
                else if (event.target.id === 'feedbackForm') {
                    event.preventDefault();
                    const form = event.target;
                    const submitBtn = form.querySelector('button[type="submit"]');
                    const originalText = submitBtn.textContent;
                    setButtonLoading(submitBtn, true, originalText);

                    // Firestore rule requires request.auth != null for feedback collection
                    if (!currentUser) {
                        showToast('Please log in to submit feedback.', true);
                        setButtonLoading(submitBtn, false, originalText);
                        return;
                    }

                    try {
                        const formData = getFormData(form);
                        await saveToFirestore('feedback', formData);
                        renderFeedbackModal(true); // Show success view
                    } catch (error) {
                        console.error('Feedback submission error:', error);
                        showToast('Could not submit feedback. Please try again.', true);
                    } finally {
                        setButtonLoading(submitBtn, false, originalText);
                    }
                }


                // Backpack Checkout Form Handler
                else if (event.target.id === 'backpackCheckoutForm') {
                    event.preventDefault();
                    console.log('Processing backpack checkout form');

                    const form = event.target;
                    const submitBtn = form.querySelector('button[type="submit"]');
                    const originalText = submitBtn.textContent;

                    try {
                        setButtonLoading(submitBtn, true, originalText);
                        const formData = getFormData(form);

                        if (!validateFullName(formData.fullName)) {
                            showToast('Validation Error: Full Name must contain more than 1 word.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return;
                        }
                        if (!validatePhoneNumber(formData.phone)) {
                            showToast('Validation Error: Phone Number must be exactly 10 digits.', true);
                            setButtonLoading(submitBtn, false, originalText);
                            return;
                        }

                        const backpack = getBackpack();
                        const totalAmount = backpack.reduce((acc, item) => acc + (Number(item.price) || 0), 0);

                        // Clear backpack from Firestore
                        const deletePromises = [];
                        const backpackSnapshot = await db.collection('backpacks').where('ownerUid', '==', currentUser.uid).get();
                        backpackSnapshot.forEach(doc => {
                            deletePromises.push(doc.ref.delete());
                        });
                        const orderData = {
                            transactionType: 'backpack_checkout',
                            items: backpack,
                            totalPrice: totalAmount,
                            buyerName: formData.fullName,
                            buyerPhone: formData.phone,
                            buyerEmail: formData.email,
                            deliveryLocation: formData.deliveryLocation,
                            deliveryDate: formData.deliveryDate,
                            paymentMethod: formData.paymentMethod,
                            type: 'Backpack Purchase',
                            status: 'Placed'
                        };

                        await Promise.all(deletePromises);
                        await saveToFirestore('orders', orderData);
                        closeAllModals();
                        showSuccessModal('Order Confirmed!', `${backpack.length} items from your backpack`, 'Your order has been placed and will be processed shortly.');

                    } catch (error) {
                        console.error('Backpack checkout error:', error);
                        showToast('Backpack order submission failed. Please try again.', true);
                    } finally {
                        setButtonLoading(submitBtn, false, originalText);
                    }
                }
            });
            
            // Handle click events (for non-form submissions)
            document.body.addEventListener('click', async function(event) {
                
                // Book Request Handler
                if (event.target.id === 'postRequestBtn') {
                    event.preventDefault();
                    console.log('Processing book request');
                    
                    const button = event.target;
                    const originalText = button.textContent;
                    
                    try {
                        setButtonLoading(button, true, originalText);

                        if (!currentUser) {
                            showToast('Please log in to post a request.', true);
                            setButtonLoading(button, false, originalText);
                            return;
                        }
                        
                        const form = button.closest('.p-8');
                        const bookTitle = form.querySelector('input[placeholder="Book Title"]')?.value || '';
                        const author = form.querySelector('input[placeholder="Author"]')?.value || '';
                        const subject = form.querySelector('input[placeholder="Subject"]')?.value || '';
                        const semester = form.querySelector('input[placeholder="Semester"]')?.value || '';
                        const email = form.querySelector('input[placeholder="Your Email Address"]')?.value || '';
                        
                        if (!bookTitle || !email) {
                            showToast('Please enter at least the book title and your email.', true);
                            return;
                        }

                        const requestData = {
                            bookTitle,
                            author,
                            subject,
                            semester,
                            requesterEmail: email,
                            status: 'Open'
                        };

                        await saveToFirestore('requests', requestData); // C. Use requests collection
                        
                        // Close existing modal first
                        closeAllModals();
                        
                        // Show success modal
                        showSuccessModal(
                            'Book Request Posted!',
                            bookTitle,
                            'Your book request has been posted successfully.'
                        );
                        
                    } catch (error) {
                        console.error('Book request error:', error);
                        showToast('Request submission failed. Please try again.', true);
                    } finally {
                        setButtonLoading(button, false, originalText);
                    }
                }
                
                // Add to Backpack Handler
                else if (event.target.id?.includes('addToBackpack') || event.target.classList?.contains('add-to-backpack-btn')) {
                    event.preventDefault();
                    console.log('Processing add to backpack');
                    
                    const button = event.target;
                    const originalText = button.textContent;
                    
                    try {
                        setButtonLoading(button, true, originalText);

                        if (!currentUser) {
                            showToast('Please log in to add items to your backpack.', true);
                            setButtonLoading(button, false, originalText);
                            return;
                        }
                        
                        // Extract item details from context
                        let itemData = {};
                        
                        // Try to get data from form context
                        const form = button.closest('form');
                        if (form) {
                            const formData = getFormData(form);
                            const summary = form.querySelector('.bg-gray-50, .bg-blue-50');
                            
                            itemData = {
                                title: summary?.querySelector('h4')?.textContent || formData.bookTitle || 'Unknown Item',
                                author: summary?.querySelector('p')?.textContent?.replace('by ', '') || formData.author || '',
                                price: formData.price || 0,
                                type: 'Backpack Item',
                                status: 'In Backpack'
                                // ownerUid added automatically by saveToFirestore
                            };
                        } else {
                            // Fallback for items outside forms
                            const parentCard = button.closest('.p-4, .p-6, .border');
                            itemData = {
                                title: parentCard?.querySelector('.font-playfair')?.textContent || 'Unknown Item',
                                author: parentCard?.querySelector('.text-sm.text-slate-500')?.textContent?.replace('by ', '') || 'N/A',
                                price: parseInt(parentCard?.querySelector('.font-roboto')?.textContent.replace('₹', ''), 10) || 0,
                                type: 'Backpack Item',
                                status: 'In Backpack'
                                // ownerUid added automatically by saveToFirestore
                            };
                        }

                        await saveToFirestore('backpacks', itemData); // C. Add to Backpacks
                        showToast('Item added to Backpack!');
                        
                    } catch (error) {
                        console.error('Add to backpack error:', error);
                        showToast('Failed to add item to backpack. Please try again.', true);
                    } finally {
                        setButtonLoading(button, false, originalText);
                    }
                }
            });
            
            // --- PART 4: FIREBASE AUTHENTICATION ---
            const authModal = document.getElementById('authModal');
            const authBtn = document.getElementById('authBtn');
            const authBtnMobile = document.getElementById('authBtnMobile');
            const mobileProfileSection = document.getElementById('mobileProfileSection');

            async function handleGoogleSignIn() {
                const provider = new firebase.auth.GoogleAuthProvider();
                try {
                    const result = await auth.signInWithPopup(provider);
                    showToast('Signed in with Google successfully!');
                    // The onAuthStateChanged listener will handle closing the modal.
                } catch (error) {
                    // The onAuthStateChanged listener will not fire on error, so no modal will close.
                    console.error("Google Sign-In Error:", error.message);
                if (error.code === 'auth/unauthorized-domain' || error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
                    showToast('Please check your browser and Google account permissions, then refresh the page and try again.', true);
                } else {
                    showToast(`Google Sign-In Failed: ${error.code}`, true);
                }
                }
            }
            window.handleGoogleSignIn = handleGoogleSignIn; // Make it globally accessible

            // --- AUTH STATE INITIALIZATION ---
            // This promise resolves once the first onAuthStateChanged event fires.
            const onAuthReady = new Promise(resolve => {
                const unsubscribe = auth.onAuthStateChanged(user => {
                    resolve(user); // Resolve with the user object (or null)
                    unsubscribe(); // Stop listening after the first check
                });
            });

            // Wait for the initial auth state before starting the app and hiding the loader
            onAuthReady.then(() => {
                window.startApp(); // Initialize the main app logic
            });

            auth.onAuthStateChanged(user => {
                currentUser = user; // For use within this module
                window.currentUser = user; // For use in other scripts
                if (user) {
                    // --- USER IS LOGGED IN ---
                    console.log('User is logged in:', user.uid, user.displayName);
                    // Automatically close the auth modal upon successful login
                    // Small delay to let success toast show
                    setTimeout(() => {
                        ModalManager.close('authModal');
                    }, 500);

                    // Hide login buttons from both navbars (with null check)
                    [authBtn, authBtnMobile].forEach(btn => {
                        if (btn) btn.classList.add('hidden');
                    });

                    // Update mobile profile section in hamburger menu - SHOW USERNAME
                    if (mobileProfileSection) {
                        const userName = user.displayName || 'User';
                        const userInitial = userName[0].toUpperCase();
                        
                        mobileProfileSection.innerHTML = `
                            <div class="flex items-center space-x-4">
                                <div class="h-14 w-14 rounded-full overflow-hidden border-2 border-blue-500 shadow-md">
                                    <img src="images/imgi_1_open%20(1).webp" alt="Profile" class="w-full h-full object-cover" width="80" height="80">
                                </div>
                                <div>
                                    <div class="text-base font-semibold text-black">${userName}</div>
                                    <div class="text-sm text-gray-500">${user.email || 'Nexbook User'}</div>
                                </div>
                            </div>
                            <button id="mobileLogoutBtn" class="inline-flex items-center text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-full px-4 py-1.5 mt-4 transition-colors duration-150 group">
                                <span>Logout</span>
                                <i data-lucide="log-out" class="h-4 w-4 ml-1.5"></i>
                            </button>
                        `;
                        
                        // Initialize Lucide icons for logout button
                        if (typeof lucide !== 'undefined') {
                            lucide.createIcons();
                        }
                        
                        // Logout handler
                        document.getElementById('mobileLogoutBtn').onclick = () => {
                            const mobileMenu = document.getElementById('mobileMenu');
                            const menuOverlay = document.getElementById('menu-overlay');
                            
                            // Close hamburger menu
                            if (mobileMenu) {
                                mobileMenu.classList.add('translate-x-full');
                                mobileMenu.classList.remove('translate-x-0');
                            }
                            if (menuOverlay) {
                                menuOverlay.classList.add('hidden');
                            }
                            document.body.classList.remove('overflow-hidden');
                            
                            // Open logout confirmation modal
                            handleAuthClick();
                        };
                    }

                    // Re-attach listeners for logged-in actions - MY ORDERS requires login
                    const myOrdersBtnMobileLogin = document.getElementById('myOrdersBtnMobile');
                    if (myOrdersBtnMobileLogin) {
                        myOrdersBtnMobileLogin.onclick = preventDoubleClick(() => { 
                            renderOrdersModal(user); 
                            ModalManager.open('myOrdersModal'); 
                        });
                    }
                    
                    const menuMyOrders = document.getElementById('menuMyOrders');
                    if (menuMyOrders) {
                        menuMyOrders.onclick = (e) => {
                            e.preventDefault();
                            if (typeof ModalManager !== 'undefined') {
                                ModalManager.open('profileDashboardModal');
                                setTimeout(() => {
                                    const myOrdersBtn = document.getElementById('dashboardMyOrdersBtn');
                                    if (myOrdersBtn) myOrdersBtn.click();
                                }, 300);
                            }
                        };
                    }
                    
                    // MY BACKPACK requires login
                    const myBackpackBtnMobileLogin = document.getElementById('myBackpackBtnMobile');
                    if (myBackpackBtnMobileLogin) {
                        myBackpackBtnMobileLogin.onclick = preventDoubleClick(() => { 
                            renderBackpackModal(user); 
                            ModalManager.open('myBackpackModal'); 
                        });
                    }
                    
                    const menuBackpack = document.getElementById('menuBackpack');
                    if (menuBackpack) {
                        menuBackpack.onclick = (e) => {
                            e.preventDefault();
                            if (typeof ModalManager !== 'undefined') {
                                ModalManager.open('profileDashboardModal');
                                setTimeout(() => {
                                    const myBackpackBtn = document.getElementById('dashboardMyBackpackBtn');
                                    if (myBackpackBtn) myBackpackBtn.click();
                                }, 300);
                            }
                        };
                    }
                } else { 
                    // --- USER IS LOGGED OUT ---
                    console.log('User is logged out.'); 
                    // Show login buttons on both navbars (with null check)
                    [authBtn, authBtnMobile].forEach(btn => {
                        if (btn) btn.classList.remove('hidden');
                    });

                    // Reset mobile profile section in hamburger menu - SHOW LOGIN BUTTON
                    if (mobileProfileSection) {
                        mobileProfileSection.innerHTML = `
                            <div class="flex items-center justify-center py-6">
                                <button id="mobileLoginBtn" class="inline-flex items-center text-base font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full px-6 py-3 transition-all duration-150 group shadow-lg">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2">
                                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                                        <polyline points="10 17 15 12 10 7"></polyline>
                                        <line x1="15" y1="12" x2="3" y2="12"></line>
                                    </svg>
                                    <span>Login</span>
                                </button>
                            </div>
                        `;
                        
                        // Login button handler
                        document.getElementById('mobileLoginBtn').onclick = () => {
                            const mobileMenu = document.getElementById('mobileMenu');
                            const menuOverlay = document.getElementById('menu-overlay');
                            
                            // Close hamburger menu
                            if (mobileMenu) {
                                mobileMenu.classList.add('translate-x-full');
                                mobileMenu.classList.remove('translate-x-0');
                            }
                            if (menuOverlay) {
                                menuOverlay.classList.add('hidden');
                            }
                            document.body.classList.remove('overflow-hidden');
                            
                            // Open login modal
                            renderAuthView('login'); 
                            ModalManager.open('authModal');
                        };
                    }

                    // Attach listeners for logged-out state - REQUIRE LOGIN FOR MY ORDERS
                    const myOrdersBtnMobileLogout = document.getElementById('myOrdersBtnMobile');
                    if (myOrdersBtnMobileLogout) {
                        myOrdersBtnMobileLogout.onclick = preventDoubleClick(() => { 
                            showToast('Please log in to view your orders.', true);
                            renderAuthView('login');
                            ModalManager.open('authModal');
                        });
                    }
                    
                    const menuMyOrders = document.getElementById('menuMyOrders');
                    if (menuMyOrders) {
                        menuMyOrders.onclick = (e) => {
                            e.preventDefault();
                            showToast('Please log in to view your orders.', true);
                            renderAuthView('login');
                            ModalManager.open('authModal');
                        };
                    }
                    
                    // REQUIRE LOGIN FOR MY BACKPACK
                    const myBackpackBtnMobileLogout = document.getElementById('myBackpackBtnMobile');
                    if (myBackpackBtnMobileLogout) {
                        myBackpackBtnMobileLogout.onclick = preventDoubleClick(() => { 
                            showToast('Please log in to view your backpack.', true);
                            renderAuthView('login');
                            ModalManager.open('authModal');
                        });
                    }
                    
                    const menuBackpack = document.getElementById('menuBackpack');
                    if (menuBackpack) {
                        menuBackpack.onclick = (e) => {
                            e.preventDefault();
                            showToast('Please log in to view your backpack.', true);
                            renderAuthView('login');
                            ModalManager.open('authModal');
                        };
                    }
                }
            });

            const handleAuthClick = (isProfileDashboardRequest = false) => {
                if (currentUser) {
                    if (isProfileDashboardRequest) {
                        renderProfileDashboard();
                        ModalManager.open('profileDashboardModal');
                    } else { // This is a logout request
                        ModalManager.open('logoutConfirmModal');
                    }
                } else {
                    renderAuthView('login'); 
                    ModalManager.open('authModal');
                }
            };

            // Add null checks for auth buttons
            if (authBtn) authBtn.onclick = handleAuthClick;
            if (authBtnMobile) authBtnMobile.onclick = () => handleAuthClick(false);

            // Logout Confirmation Logic
            document.getElementById('cancelLogoutBtn').addEventListener('click', () => {
                ModalManager.close('logoutConfirmModal');
            });
            document.getElementById('confirmLogoutBtn').addEventListener('click', () => {
                auth.signOut().catch(error => {
                    console.error("Sign out error", error);
                    showToast('Logout failed. Please try again.', true);
                });
                ModalManager.close('logoutConfirmModal');
                showToast('You have been logged out.');
            });
            
            // --- PART 5: MY ORDERS PAGE ---
            async function cancelOrder(orderId) {
                if (!currentUser || !orderId) {
                    // NEW: Close the confirmation modal if it's open
                    const confirmModal = document.getElementById('confirmActionModal');
                    if (confirmModal) ModalManager.close('confirmActionModal');

                    showToast('Could not cancel order. Please try again.', true);
                    return;
                }
                try {
                    const orderRef = db.collection('orders').doc(orderId);
                    await orderRef.update({ status: 'Cancelled' });
                    showToast('Order has been cancelled.');
                    // NEW: Close any open modals (like the confirmation modal)
                    ModalManager.close('confirmActionModal');
                    ModalManager.close('cancelOrderModal');
                    renderOrdersModal(currentUser); // Refresh the modal view
                } catch (error) {
                    console.error("Error cancelling order:", error);
                    showToast('Failed to cancel order. Please try again.', true);
                    ModalManager.close('confirmActionModal');
                }
            }
            // Make it globally accessible
            window.cancelOrder = cancelOrder;

            // NEW: Function to show the cancellation reason modal
            function showCancelReasonModal(orderId) {
                const modal = document.getElementById('cancelOrderModal');
                const orderCard = document.querySelector(`.order-card[data-order-id="${orderId}"]`);
                if (!orderCard) return;

                orderCard.innerHTML = `
                    <div class="p-8">
                        <form id="cancelReasonForm" class="space-y-3">
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="reason" value="Ordered by mistake" class="mr-3" checked> Ordered by mistake</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="reason" value="Found a better price" class="mr-3"> Found a better price elsewhere</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="reason" value="Delivery time too long" class="mr-3"> Delivery time too long</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="reason" value="Change address or item" class="mr-3"> Want to change address or item</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="reason" value="Other" class="mr-3"> Other</label>
                            <textarea name="other_reason" placeholder="Please specify..." class="w-full p-2 border border-gray-300 rounded-md hidden mt-2"></textarea>
                            <div class="flex gap-4 pt-4">
                                <button type="button" class="inline-cancel-btn w-full h-12 bg-gray-200 text-gray-800 rounded-lg font-semibold button-animation">Don't Cancel</button>
                                <button type="submit" class="w-full h-12 bg-red-600 text-white rounded-lg font-semibold button-animation">Proceed to Cancel</button>
                            </div>
                        </form>
                    </div>
                `;

                const form = orderCard.querySelector('#cancelReasonForm');
                const otherTextarea = form.querySelector('textarea[name="other_reason"]');

                form.addEventListener('change', (e) => {
                    if (e.target.name === 'reason') {
                        otherTextarea.classList.toggle('hidden', e.target.value !== 'Other');
                    }
                });

                orderCard.querySelector('.inline-cancel-btn').onclick = () => renderOrdersModal(currentUser);

                form.onsubmit = (e) => {
                    e.preventDefault();
                    const reason = new FormData(form).get('reason');
                    if (reason === 'Other' && !otherTextarea.value.trim()) {
                        showToast('Please specify a reason.', true);
                        return;
                    }
                    showConfirmationModal(orderId);
                };
            }

            // NEW: Function to show the final confirmation modal
            function showConfirmationModal(orderId) {
                const modal = document.getElementById('confirmActionModal');
                const title = modal.querySelector('#confirmActionTitle');
                const message = modal.querySelector('#confirmActionMessage');
                const confirmBtn = modal.querySelector('#confirmActionConfirmBtn');
                const cancelBtn = modal.querySelector('#confirmActionCancelBtn');
                const icon = modal.querySelector('#confirmActionIcon');

                title.textContent = 'Are you sure?';
                message.textContent = 'Are you sure you want to cancel this order?';
                confirmBtn.textContent = 'Yes, Cancel Order';
                cancelBtn.textContent = 'No, Keep Order';
                icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>`;

                confirmBtn.onclick = () => cancelOrder(orderId);
                cancelBtn.onclick = () => ModalManager.close('confirmActionModal');

                ModalManager.open('confirmActionModal');
            }

            // NEW: Show order options menu
            function showOrderOptions(button, orderId, status) {
                // Close any other open menus
                document.querySelectorAll('.order-options-menu').forEach(menu => menu.remove());

                // NEW: Get the full order object from a data attribute on the button
                const orderDataString = button.dataset.orderObject;
                const order = orderDataString ? JSON.parse(orderDataString) : null;

                const menuTemplate = document.getElementById('order-options-template').firstElementChild.cloneNode(true);
                menuTemplate.classList.add('order-options-menu');
                // NEW: Add a close button to the menu
                menuTemplate.innerHTML = `
                    <button class="absolute top-1 right-1 p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full close-order-options">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                    <div class="mt-4"></div>
                `;

                // NEW: Function to handle sharing
                const handleShare = (order, orderId) => {
                    const shareText = `Check out my Nexbook order details:\nOrder ID: ${orderId}\nItem: ${order.item || (order.items && order.items.map(i => i.title).join(', '))}\nStatus: ${order.status}`;
                    if (navigator.share) {
                        navigator.share({ title: 'Nexbook Order Details', text: shareText, url: window.location.href });
                    } else {
                        showToast('Sharing is not supported on your browser.');
                    }
                };

                let optionsHTML = '';

                if (status === 'Delivered' || status === 'Completed') {
                    optionsHTML = `<div class="max-h-60 overflow-y-auto">
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="view-details"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>View Details</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="download-invoice"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Download Invoice</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="report-problem"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.1l4 4-4 4"/><path d="M3 12.6v-2.1c0-2 1-3.5 3-4.5"/><path d="M21 12.6v-2.1c0-2-1-3.5-3-4.5"/><path d="M7 21.9l-4-4 4-4"/><path d="M3 11.4v2.1c0 2 1 3.5 3 4.5"/><path d="M21 11.4v2.1c0 2-1 3.5-3 4.5"/></svg>Return / Replace Item</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="write-review"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>Write a Review</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="buy-again"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/><path d="M16 16.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"/><path d="M8.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"/><path d="M12 12v6"/><path d="M9 15h6"/></svg>Buy Again</button>
                        <div class="border-t my-1"></div>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" data-action="report-problem"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Report a Problem</button>
                    </div>`;
                } else if (status === 'Cancelled') {
                    optionsHTML = `<div class="max-h-60 overflow-y-auto">
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="view-details"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>View Details</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="buy-again"><span class="material-symbols-outlined w-6 h-6 text-gray-500 text-xl">shopping_cart</span>Reorder / Buy Again</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="download-invoice"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Download Invoice / Bill</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="track-refund"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="2" y2="6"/><line x1="12" x2="12" y1="18" y2="22"/><line x1="4.93" x2="7.76" y1="4.93" y2="7.76"/><line x1="16.24" x2="19.07" y1="16.24" y2="19.07"/><line x1="2" x2="6" y1="12" y2="12"/><line x1="18" x2="22" y1="12" y2="12"/><line x1="4.93" x2="7.76" y1="19.07" y2="16.24"/><line x1="16.24" x2="19.07" y1="7.76" y2="4.93"/></svg>Track Refund</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="share-details"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>Share Order Details</button>
                        <div class="border-t my-1"></div>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" data-action="report-problem"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Report a Problem</button>
                    </div>`;
                } else { // For Pending, Shipped, etc.
                    optionsHTML = `<div class="max-h-60 overflow-y-auto">
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="view-details"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>View Details</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="change-date"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>Change Delivery Date</button>
                        <a href="mailto:contact@nexbook.tech?subject=Support for Order ${orderId}" class="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Contact Support</a>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100" data-action="download-invoice"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>View Invoice</button>
                        <div class="border-t my-1"></div>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" data-action="cancel-order"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>Cancel Order</button>
                        <button class="order-action-btn flex items-center gap-3 w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" data-action="report-problem"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Report a Problem</button>
                    </div>`;
                }
                menuTemplate.querySelector('div').insertAdjacentHTML('afterend', optionsHTML);
                button.parentElement.appendChild(menuTemplate);


                // NEW: Add listener for the new close button
                menuTemplate.querySelector('.close-order-options').addEventListener('click', (e) => {
                    e.preventDefault();
                    menuTemplate.remove();
                });

                // Add listener for the cancel button inside the new menu
                menuTemplate.querySelectorAll('.order-action-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        const action = btn.dataset.action;
                        menuTemplate.remove(); // Close menu on action
                        switch(action) {
                            case 'cancel-order':
                                showCancelReasonModal(orderId);
                                break;
                            case 'view-details':
                                renderOrderDetailsModal(order, orderId);
                                break;
                            case 'change-date':
                                renderChangeDateModal(orderId, order.deliveryDate);
                                break;
                            case 'download-invoice':
                                renderInvoiceModal(order, orderId);
                                break;
                            case 'buy-again':
                                // This assumes a function `handleBuy` exists and can take an order object
                                if (order.items && Array.isArray(order.items)) {
                                    // This was a multi-item (backpack) order.
                                    renderBackpackCheckoutModal(order.items);
                                    ModalManager.open('backpackCheckoutModal');
                                } else {
                                    // This was a single-item order.
                                    handleBuy({ title: order.item, price: order.price, author: order.author || 'N/A' });
                                }
                                break;
                            case 'track-refund':
                                // NEW: Show refund info modal for POD orders
                                const confirmModal = document.getElementById('confirmActionModal');
                                const title = confirmModal.querySelector('#confirmActionTitle');
                                const message = confirmModal.querySelector('#confirmActionMessage');
                                const confirmBtn = confirmModal.querySelector('#confirmActionConfirmBtn');
                                const cancelBtn = confirmModal.querySelector('#confirmActionCancelBtn');
                                const icon = confirmModal.querySelector('#confirmActionIcon');

                                title.textContent = 'Refund Information';
                                message.textContent = 'This was a "Pay on Delivery" order. Since no payment was made online, no refund is applicable.';
                                confirmBtn.textContent = 'Okay, Got It';
                                cancelBtn.classList.add('hidden'); // Hide the cancel button
                                icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;

                                confirmBtn.onclick = () => {
                                    ModalManager.close('confirmActionModal');
                                    cancelBtn.classList.remove('hidden'); // Show it again for next time
                                };
                                ModalManager.open('confirmActionModal');
                                break;
                            case 'share-details':
                                handleShare(order, orderId);
                                break;
                            case 'report-problem':
                                renderReportProblemModal(orderId);
                                break;
                        }
                    });
                });
                // Close menu when clicking outside
                setTimeout(() => {
                    document.addEventListener('click', function closeMenu(e) {
                        if (!menuTemplate.contains(e.target) && !button.contains(e.target)) {
                            menuTemplate.remove();
                            document.removeEventListener('click', closeMenu);
                        }
                    });
                }, 0);
            }

            // NEW: Render Order Details Modal
            function renderOrderDetailsModal(order, orderId) {
                const content = document.getElementById('orderDetailsContent');
                if (!order) {
                    content.innerHTML = `<p class="text-center text-gray-500 py-8">Order details not found.</p>`;
                    ModalManager.open('orderDetailsModal');
                    return;
                }

                const itemsSummary = Array.isArray(order.items)
                    ? order.items.map(item => `<div class="flex justify-between py-2 border-b"><span class="font-medium">${item.title}</span><span class="font-roboto">${item.price === 'FREE' ? 'FREE' : '₹' + item.price}</span></div>`).join('')
                    : `<div class="flex justify-between py-2 border-b"><span class="font-medium">${order.item}</span><span class="font-roboto">₹${order.price}</span></div>`;

                const paymentStatus = (order.status === 'Delivered' || order.status === 'Completed') ? '<span class="font-semibold text-green-600">Paid</span>' : '<span class="font-semibold text-red-500">Unpaid</span>';


                content.innerHTML = `
                    <div class="space-y-6">
                        <div>
                            <p class="text-sm text-gray-500">Order ID</p>
                            <p class="font-mono text-gray-700">${orderId}</p>
                        </div>
                        <div class="bg-gray-50 rounded-lg p-4">
                            <h3 class="font-bold text-lg mb-2">Items</h3>
                            ${itemsSummary}
                            <div class="flex justify-between font-bold text-lg pt-2"><span>Total</span><span class="font-roboto">₹${order.totalPrice || order.price}</span></div>
                        </div>
                        <div>
                            <h3 class="font-bold text-lg mb-2">Delivery Details</h3>
                            <p><span class="font-semibold">Name:</span> ${order.buyerName}</p>
                            <p><span class="font-semibold">Phone:</span> ${order.buyerPhone}</p>
                            <p><span class="font-semibold">Location:</span> ${order.deliveryLocation}</p>
                            <p><span class="font-semibold">Date:</span> ${order.deliveryDate} <span class="text-sm text-gray-500"> (Ordered: ${new Date(order.createdAt.seconds * 1000).toLocaleString()})</span></p>
                        </div>
                        <div>
                            <h3 class="font-bold text-lg mb-2">Payment</h3>
                            <p><span class="font-semibold">Method:</span> ${order.paymentMethod}</p>
                            <p><span class="font-semibold">Status:</span> ${paymentStatus}</p>
                        </div>
                    </div>
                `;
                ModalManager.open('orderDetailsModal');
            }

            // NEW: Render Change Delivery Date Modal
            function renderChangeDateModal(orderId, currentDate) {
                const orderCard = document.querySelector(`.order-card[data-order-id="${orderId}"]`);
                if (!orderCard) return;

                const getNextDeliveryDates = () => {
                    const dates = []; let today = new Date();
                    for (let i = 0; i < 14 && dates.length < 4; i++) {
                        let nextDate = new Date(today); nextDate.setDate(today.getDate() + i);
                        const day = nextDate.getDay(); if (day === 1 || day === 4) { dates.push(nextDate.toDateString()); }
                    } return dates;
                };
                const deliveryDates = getNextDeliveryDates();
                orderCard.innerHTML = `
                    <div class="p-8">
                        <form id="changeDateForm">
                            <div class="grid grid-cols-2 gap-4 mb-6">
                                ${deliveryDates.map(date => `<label class="flex-1"><input type="radio" name="deliveryDate" value="${date}" required class="sr-only peer"/><div class="p-3 text-center border rounded-lg peer-checked:bg-blue-600 peer-checked:text-white peer-checked:border-blue-600 cursor-pointer">${date}</div></label>`).join('')}
                            </div>
                            <div class="flex gap-4">
                                <button type="button" class="inline-cancel-btn w-full h-12 bg-gray-200 text-gray-800 rounded-lg font-semibold button-animation">Cancel</button>
                                <button type="submit" class="w-full h-12 bg-blue-600 text-white rounded-lg font-semibold button-animation">Update Date</button>
                            </div>
                        </form>
                    </div>
                `;
                orderCard.querySelector('.inline-cancel-btn').onclick = () => renderOrdersModal(currentUser);
                orderCard.querySelector('#changeDateForm').onsubmit = async (e) => {
                    e.preventDefault();
                    const newDate = new FormData(e.target).get('deliveryDate');
                    if (!newDate) {
                        showToast('Please select a new date.', true);
                        return;
                    }
                    try {
                        await db.collection('orders').doc(orderId).update({ deliveryDate: newDate });
                        showToast('Delivery date updated successfully!');
                        renderOrdersModal(currentUser); // Refresh view
                    } catch (error) {
                        showToast('Failed to update date. Please try again.', true);
                        console.error("Date change error:", error);
                    }
                };
            }

            // NEW: Render Report a Problem Modal
            function renderReportProblemModal(orderId) {
                const modal = document.getElementById('reportProblemModal');
                const content = modal.querySelector('.modal-content');
                content.innerHTML = `
                    <div class="p-8">
                        <h2 class="text-2xl font-bold mb-2">Report a Problem</h2>
                        <p class="text-gray-600 mb-6">Order ID: ${orderId}</p>
                        <form id="reportProblemForm" class="space-y-3">
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="change_address" class="mr-3" checked> I want to change my delivery address</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="change_variant" class="mr-3"> I want to change the product variant / size / color</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="add_remove_item" class="mr-3"> I want to add / remove an item from my order</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="cancel_order" class="mr-3"> I want to cancel my order</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="wrong_contact" class="mr-3"> I entered wrong contact number or email</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="order_query" class="mr-3"> I have a query about my order</label>
                            <label class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="issue" value="other" class="mr-3"> Other</label>
                            <textarea name="other_issue" placeholder="Please describe your issue..." class="w-full p-2 border border-gray-300 rounded-md hidden mt-2"></textarea>
                            <div class="flex gap-4 pt-4">
                                <button type="button" id="closeReportProblemBtn" class="w-full h-12 bg-gray-200 text-gray-800 rounded-lg font-semibold button-animation">Cancel</button>
                                <button type="submit" class="w-full h-12 bg-blue-600 text-white rounded-lg font-semibold button-animation">Submit Report</button>
                            </div>
                        </form>
                    </div>
                `;
                ModalManager.open('reportProblemModal');

                const form = content.querySelector('#reportProblemForm');
                const otherTextarea = form.querySelector('textarea[name="other_issue"]');
                form.addEventListener('change', (e) => {
                    if (e.target.name === 'issue') {
                        otherTextarea.classList.toggle('hidden', e.target.value !== 'Other');
                    }
                });

                document.getElementById('closeReportProblemBtn').onclick = () => ModalManager.close('reportProblemModal');
                form.onsubmit = async (e) => {
                    e.preventDefault();
                    const formData = new FormData(form);
                    const issue = formData.get('issue');
                    const other_issue = formData.get('other_issue');
                    if (issue === 'Other' && !other_issue.trim()) {
                        showToast('Please describe your issue.', true);
                        return;
                    }
                    try {
                        await saveToFirestore('reports', { orderId, issue, details: other_issue, status: 'Open' });
                        ModalManager.close('reportProblemModal');
                        showToast('✅ Your issue has been reported! Our support team will get back to you within 24 hours.');
                    } catch (error) {
                        showToast('Failed to submit report. Please try again.', true);
                        console.error("Report submission error:", error);
                    }
                };
            }

            // NEW: Render Invoice Modal (Print-based)
            async function renderInvoiceModal(order, orderId) {
                await ensureLazyModalLoaded('invoiceModal');
                const modal = document.getElementById('invoiceModal');
                if (!modal) return;
                const content = modal.querySelector('.modal-content');
                
                // Generate a unique invoice number from the order ID
                const invoiceNumber = `INV-${orderId.substring(0, 4).toUpperCase()}-${(order.createdAt.seconds % 10000).toString().padStart(4, '0')}`;

                const isMultiItem = Array.isArray(order.items) && order.items.length > 0;
                const itemsToRender = isMultiItem ? order.items : [{ title: order.item, price: order.price, quantity: order.quantity || 1, author: order.author || 'N/A' }];

                const itemsHTML = Array.isArray(order.items)
                    ? order.items.map(item => `
                        <tr class="border-b">
                            <td class="py-3 pr-3">
                                <p class="font-semibold">${item.title}</p>
                                <p class="text-sm text-gray-500">${item.author || 'Book'}</p>
                            </td>
                            <td class="py-3 px-3 text-center">${item.quantity || 1}</td>
                            <td class="py-3 px-3 text-right font-roboto">₹${item.price}</td>
                            <td class="py-3 pl-3 text-right font-roboto">₹${(item.quantity || 1) * item.price}</td>
                        </tr>`).join('')
                    : `
                        <tr class="border-b">
                            <td class="py-3 pr-3">
                                <p class="font-semibold">${order.item}</p>
                                <p class="text-sm text-gray-500">${order.author || 'Book'}</p>
                            </td>
                            <td class="py-3 px-3 text-center">${order.quantity || 1}</td>
                            <td class="py-3 px-3 text-right font-roboto">₹${order.price}</td>
                            <td class="py-3 pl-3 text-right font-roboto">₹${(order.quantity || 1) * order.price}</td>
                        </tr>`;

                const paymentStatusText = (order.status === 'Delivered' || order.status === 'Completed') ? '<span class="font-semibold text-green-600">Paid</span>' : '<span class="font-semibold text-orange-500">Pending</span>';
                const subtotal = isMultiItem ? order.totalPrice : order.price;

                content.innerHTML = ` 
                    <button id="closeInvoiceModalBtn" class="absolute top-4 right-4 bg-gray-100 rounded-full p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-all button-animation z-20" aria-label="Close">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                    <div class="flex-shrink-0 flex items-center justify-between p-6 border-b sticky top-0 bg-white/80 backdrop-blur-md z-10">
                        <h2 class="text-2xl font-bold logo-font">Invoice / Receipt</h2>
                        <div>
                            <button id="printInvoiceBtn" class="bg-blue-100 text-blue-700 font-semibold py-2 px-4 rounded-lg button-animation mr-12 relative">Download PDF</button>
                        </div>
                    </div>
                    <div id="invoice-printable-area" class="p-8 overflow-y-auto">
                        <div class="flex justify-between items-start mb-8">
                            <div>
                                <h2 class="text-3xl font-bold logo-font text-blue-600">Nexbook</h2>
                                <p class="text-gray-600">Your Campus, Your Community, Your Nexbook.</p>
                                <p class="text-gray-600">thenexbook.com</p>
                            </div>
                            <div class="text-right">
                                <h2 class="text-2xl font-bold">INVOICE</h2>
                                <p class="text-sm text-gray-500">Invoice #: ${invoiceNumber}</p>
                                <p class="text-sm text-gray-500">Order ID: ${orderId.substring(0, 10)}...</p>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-8 mb-8"> 
                            <div>
                                <h3 class="font-bold">Bill To:</h3>
                                <p>${order.buyerName || 'N/A'}</p>
                                <p class="text-sm text-gray-600">${order.buyerEmail || ''}</p>
                                <p class="text-sm text-gray-600">${order.buyerPhone || ''}</p>
                            </div>
                            <div class="text-right"><h3 class="font-bold">Ship To:</h3><p>${order.deliveryLocation}</p><h3 class="font-bold mt-2">Invoice Date:</h3><p>${new Date(order.createdAt.seconds * 1000).toLocaleString()}</p></div>
                        </div>
                        <table class="w-full text-left">
                            <thead><tr class="bg-gray-100"><th class="p-2 font-bold rounded-l-lg">Item / Description</th><th class="p-2 font-bold text-center">Qty</th><th class="p-2 font-bold text-right">Unit Price</th><th class="p-2 font-bold text-right rounded-r-lg">Total</th></tr></thead>
                            <tbody>${itemsHTML}</tbody>
                            <tfoot>
                                <tr class="border-t-2"><td colspan="3" class="pt-4 font-semibold text-right">Subtotal</td><td class="pt-4 font-semibold text-right font-roboto">₹${subtotal}</td></tr>
                                <tr><td colspan="3" class="py-1 text-right">Shipping</td><td class="py-1 text-right font-roboto">FREE</td></tr>
                                <tr><td colspan="3" class="py-1 text-right">Discount</td><td class="py-1 text-right font-roboto">₹0.00</td></tr>
                                <tr class="border-t-2 border-gray-800"><td colspan="3" class="pt-2 text-xl font-bold text-right">Grand Total</td><td class="pt-2 text-xl font-bold text-right font-roboto">₹${subtotal}</td></tr>
                            </tfoot>
                        </table>
                        <div class="mt-10">
                            <h3 class="font-bold">Payment Info</h3>
                            <p>Method: ${order.paymentMethod || 'Pay on Delivery'}</p>
                            <p>Status: ${paymentStatusText}</p>
                        </div>
                        <div class="text-center text-gray-500 mt-12 border-t pt-6">
                            <p class="font-semibold">Thank you for shopping with Nexbook!</p>
                            <p class="text-sm">For support, contact: contact@nexbook.tech</p>
                            <p class="text-xs mt-4"><strong>Terms & Conditions:</strong> Payment is due upon delivery.</p>
                        </div>
                    </div>
                `;
                ModalManager.open('invoiceModal');
                document.getElementById('closeInvoiceModalBtn').onclick = () => ModalManager.close('invoiceModal');
                document.getElementById('printInvoiceBtn').onclick = async () => {
                    const button = document.getElementById('printInvoiceBtn');
                    const originalText = button.textContent;
                    setButtonLoading(button, true, 'Loading libs...');
                    const invoiceElement = document.getElementById('invoice-printable-area');
                    const originalHeight = invoiceElement.style.height;
                    const originalOverflow = invoiceElement.style.overflowY;
                    try {
                        await loadPdfLibs();
                        setButtonLoading(button, true, 'Downloading...');
                        const { jsPDF } = window.jspdf;
                        invoiceElement.style.height = 'auto';
                        invoiceElement.style.overflowY = 'visible';
                        const canvas = await html2canvas(invoiceElement, { scale: 2, useCORS: true });
                        const imgData = canvas.toDataURL('image/png');
                        const pdf = new jsPDF('p', 'mm', 'a4');
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                        pdf.save(`Nexbook-Invoice-${orderId.substring(0, 8)}.pdf`);
                    } catch (error) {
                        console.error("PDF generation failed:", error);
                        showToast('Could not generate PDF. Please try again.', true);
                    } finally {
                        setButtonLoading(button, false, originalText);
                        invoiceElement.style.height = originalHeight;
                        invoiceElement.style.overflowY = originalOverflow;
                    }
                };
            }

            window.renderOrdersModal = async function(user) {
                if (!user) {
                    myOrdersContent.innerHTML = `<div class="text-center text-gray-500 py-16">Please log in to see your orders.</div>`;
                    return;
                }

                // Set loading state: make the container a flex-center box
                myOrdersContent.className = 'flex-grow flex items-center justify-center';
                myOrdersContent.innerHTML = `
                    <div class="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                `;

                try {
                    const ordersSnapshot = await db.collection('orders').where('ownerUid', '==', user.uid).orderBy('createdAt', 'desc').get();
                    // Restore original classes after loading
                    myOrdersContent.className = 'p-8 overflow-y-auto';

                    if (ordersSnapshot.empty) {
                        myOrdersContent.innerHTML = `<div class="text-center text-gray-500 py-16">You have no past orders.</div>`;
                        return;
                    }

                    let ordersHTML = '<div class="space-y-8">';
                    ordersSnapshot.forEach(doc => {
                        const order = doc.data();
                        const orderId = doc.id;
                        // Generate a 5-digit order number from the timestamp
                        const numericOrderId = (order.createdAt.seconds * 1000 + order.createdAt.nanoseconds / 1000000) % 100000;
                        const status = order.status || 'Placed'; // Default to 'Placed'
                        const statuses = ['Placed', 'Shipped', 'Delivered']; // Simplified statuses
                        const currentStatusIndex = statuses.indexOf(status); // Corrected to use statuses array

                        const itemsSummary = Array.isArray(order.items) 
                            ? order.items.map(item => `<h4 class="text-xl font-bold text-gray-800">${item.title} <span class="font-roboto">(${item.price === 'FREE' ? 'FREE' : '₹' + item.price})</span></h4>`).join('')
                            : `<h4 class="text-xl font-bold text-gray-800">${order.item} <span class="font-roboto">(₹${order.price})</span></h4>`;

                        // NEW: Conditional rendering for status tracker
                        const statusTrackerHTML = status === 'Cancelled'
                            ? `
                            <div class="text-center py-4 bg-red-50 rounded-lg border border-red-200 mt-4">
                                <p class="text-lg font-bold text-red-600">Order Cancelled</p>
                            </div>
                            `
                            : `
                            <div class="order-status-tracker">
                                ${statuses.map((s, index) => {
                                    const isActive = index <= currentStatusIndex;
                                    const placedIcon = (s === 'Placed' && isActive) ? `<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>` : '';
                                    return `
                                    <div class="status-step ${isActive ? 'active' : ''}">
                                        <div class="status-dot relative">${placedIcon}</div>
                                        <p class="text-xs font-semibold mt-1">${s}</p>
                                    </div>`;
                                }).join('')}
                            </div>`;

                        const optionsBtnHtml = `
                            <div class="relative">
                                <button class="order-options-btn p-1 rounded-full hover:bg-gray-100" data-order-id="${orderId}" data-status="${status}" data-order-object='${JSON.stringify(order)}'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                                </button>
                            </div>`;

                        ordersHTML += `
                            <div class="order-card bg-white rounded-2xl shadow-md border p-6" data-order-id="${orderId}">
                                <div class="flex justify-between items-start mb-4">
                                    <div class="font-bold text-lg">
                                        <h3>Order <span class="font-roboto">${String(Math.floor(numericOrderId)).padStart(5, '0')}</span></h3>
                                        <p class="text-sm text-gray-500 font-sans font-normal">Date: ${new Date(order.createdAt.seconds * 1000).toLocaleDateString()}</p>
                                    </div>
                                    ${optionsBtnHtml}
                                </div>
                                <div class="mb-6">
                                    ${itemsSummary}
                                    <p class="text-xs text-gray-400 mt-1">Order ID: ${orderId}</p>
                                </div>
                                
                                ${statusTrackerHTML}
                            </div>
                        `;
                    });
                    ordersHTML += '</div>';
                    myOrdersContent.innerHTML = ordersHTML;

                    // Add event listeners for the new 3-dot menu buttons
                    myOrdersContent.querySelectorAll('.order-options-btn').forEach(btn => {
                        btn.addEventListener('click', function(e) {
                            e.stopPropagation();
                            showOrderOptions(this, this.dataset.orderId, this.dataset.status);
                        });
                    });

                } catch (error) {
                    if (error.code === 'failed-precondition') {
                        console.error("Firestore Index Error:", error.message);
                        console.error("Please create the required composite index in your Firebase console.");
                    } else {
                        console.error("Error fetching orders:", error);
                    }
                    console.error("Error fetching orders:", error);
                    myOrdersContent.innerHTML = `<div class="text-center text-red-500 py-16">Failed to load orders. Please try again.</div>`;
                }
            }

            // --- NEW MOBILE NAV LOGIC ---
            const mobileNavContainer = document.querySelector('.mobile-nav-container');
            const mobileNavItems = document.querySelectorAll('.mobile-nav-item');

            function handleNavClick(e) {
                // Check if the link is external or meant to open in a new tab. If so, do nothing.
                const isExternalLink = e.currentTarget.getAttribute('target') === '_blank';
                if (isExternalLink) {
                    return; // Let the browser handle the click
                }
                
                // NEW: Check if the clicked item is the "Buy" button.
                // If it is, we should NOT prevent the default behavior, so it can navigate to buy-books.html.
                const itemTypeCheck = e.currentTarget.dataset.item;
                if (itemTypeCheck === 'buy') {
                    // Allow the link to navigate normally.
                    return;
                }

                // For all other items, prevent the default anchor behavior to handle it with JS.
                e.preventDefault();

                const item = e.currentTarget;
                const itemType = item.dataset.item;

                mobileNavItems.forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                switch (itemType) {
                    case 'home':
                        document.getElementById('top')?.scrollIntoView({ behavior: 'smooth' });
                        break;
                    case 'buy':
                        document.getElementById('browse-courses')?.scrollIntoView({ behavior: 'smooth' });
                        break;
                    case 'think':
                        // Smooth scroll to Thinkly AI section - NO page jump!
                        const thinklySection = document.getElementById('thinkly-ai-hero');
                        if (thinklySection) {
                            thinklySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                        break;
                    case 'profile':
                        // hamburgerBtn.click(); // Open the main mobile menu
                        renderProfileDashboard(); // Prepare the content
                        ModalManager.open('profileDashboardModal'); // Open the modal
                        break;
                }
            }

            mobileNavItems.forEach(item => {
                item.addEventListener('click', handleNavClick);
            });

            // --- Mobile Nav Hide on Scroll ---
            const mobileNavbar = document.querySelector('.mobile-nav-container');
            let lastMobileNavScrollY = window.scrollY;
            const scrollDelta = 10;
            let mobileNavTicking = false;

            window.addEventListener('scroll', () => {
                if (!mobileNavTicking) {
                    window.requestAnimationFrame(() => {
                        const currentScrollY = window.scrollY;

                        if (Math.abs(lastMobileNavScrollY - currentScrollY) <= scrollDelta) {
                            mobileNavTicking = false;
                            return;
                        }

                        const shouldHide = currentScrollY > lastMobileNavScrollY && currentScrollY > 100;
                        if (mobileNavbar) {
                            mobileNavbar.classList.toggle('nav-hidden', shouldHide);
                        }
                        
                        lastMobileNavScrollY = currentScrollY <= 0 ? 0 : currentScrollY;
                        mobileNavTicking = false;
                    });
                    mobileNavTicking = true;
                }
            }, { passive: true });

            // This function will be called by the Firebase auth script once the auth state is known.
            window.startApp = () => {
                console.log('Auth state confirmed. Starting app...');
                initialize();

                // --- Thinkly AI Button Handlers ---
                const handleThinklyClick = (e) => {
                    if (e) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                    console.log('Thinkly AI button clicked - opening directly'); // Debug log
                    
                    // 🔥 INSTANT OPEN - Skip home bar, direct to fullscreen
                    const thinklyHero = document.getElementById('thinkly-ai-hero');
                    const expandedView = document.querySelector('#thinkly-ai-hero #expandedView');
                    
                    if(expandedView) {
                        // Save current scroll position
                        const scrollY = window.scrollY;
                        window.thinklyScrollPosition = scrollY;
                        
                        // 🔥 Skip home bar (zero flash)
                        thinklyHero.classList.add('skip-home');
                        
                        // 🔥 Open fullscreen instantly
                        expandedView.classList.add('visible');
                        
                        // 📱 CRITICAL: Push history state for back button
                        if (!window.thinklyHistoryPushed) {
                            history.pushState({ thinklyExpanded: true }, '', window.location.href);
                            window.thinklyHistoryPushed = true;
                        }
                        
                        // Freeze body — use overflow:hidden (no position:fixed jump)
                        requestAnimationFrame(() => {
                            document.documentElement.style.overflow = "hidden";
                            document.body.style.overflow = "hidden";
                        });
                        
                        console.log('Thinkly AI opened in fullscreen directly'); // Debug log
                    }
                };
                // Expose globally so mobileThinklyBtn (outside this scope) can also call it
                window.handleThinklyClick = handleThinklyClick;

                document.getElementById('aiHelperBtnNav')?.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleThinklyClick(e);
                });
                document.getElementById('aiHelperBtnMobile')?.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleThinklyClick(e);
                });

                // --- Mobile Bottom Nav Thinkly AI Button - same as EMO bot click ---
                const mobileThinklyBtnInner = document.getElementById('mobileThinklyBtn');
                if (mobileThinklyBtnInner) {
                    mobileThinklyBtnInner.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        // Use openThinklyChat (same as EMO bot) if available, else fallback
                        if (typeof window.openThinklyChat === 'function') {
                            window.openThinklyChat();
                        } else {
                            handleThinklyClick(e);
                        }
                    });
                    console.log('✅ Mobile Thinkly AI button connected (inner)');
                }
            };

            console.log('Enhanced Firebase form handlers initialized!');

            // --- Smooth scroll: AcademyX nav links + hamburger link ---
            document.querySelectorAll('a[href="#academy-x"]').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    // Close hamburger if open
                    const mobileMenu = document.getElementById('mobileMenu');
                    const menuOverlay = document.getElementById('menu-overlay');
                    if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
                        mobileMenu.classList.add('hidden');
                        if (menuOverlay) menuOverlay.classList.add('hidden');
                        document.body.style.overflow = '';
                    }
                    const target = document.getElementById('academy-x');
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            });

            // --- Smooth scroll: Hero Buy Books button ---
            document.querySelectorAll('a[href="#browse-courses"]').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const target = document.getElementById('browse-courses');
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            });

        });

