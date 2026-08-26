// === Block 37 ===
document.addEventListener('DOMContentLoaded', () => {
    // Parse URL parameters
    const params = new URLSearchParams(window.location.search);
    const section = params.get('section'); // pyq, notes, etc.
    const degree = params.get('degree');
    const subject = params.get('subject');

    if (section) {
        console.log(`🔗 Deep Link Detected: ${section} > ${degree} > ${subject}`);

        // Wait briefly for data to initialize
        setTimeout(() => {
            if (typeof openUnifiedModal === 'function') {
                // 1. Open the main modal
                openUnifiedModal(section);

                // 2. If degree is present, navigate deep
                if (degree && typeof unifiedModalState !== 'undefined') {
                    unifiedModalState.selectedDegree = degree;

                    // 3. If subject is present, navigate deeper
                    if (subject) {
                        unifiedModalState.selectedSubject = subject;
                    }

                    // Force render of the specific view
                    if (typeof renderUnifiedModal === 'function') {
                        renderUnifiedModal();
                    }
                }
            }
        }, 500);
    }
});

// === Block 38 ===
(function () {
    // Superseded by initThinklyMobileController below. Keeping this block inert avoids
    // duplicate visualViewport writers, which caused Android composer drift.
})();

// === Block 39 ===
document.addEventListener('click', function (e) {
    if (e.target.matches('.buy-now-btn, .buy-btn, [data-action="buy"]')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof showSuccessModal === 'function') {
            showSuccessModal(
                "Out of Stock",
                "Item Unavailable",
                "Thank you for your interest! We apologize, but this book is currently out of stock. We are working to restock it soon. Please wait and check back. Thank you for your patience!"
            );
        } else {
            alert("Thank you for your interest! We apologize, but this book is currently out of stock. We are working to restock it soon. Please wait and check back. Thank you for your patience!");
        }
        return false;
    }

    if (e.target.matches('.sell-book-btn, .sell-btn, #sellBookBtnHero')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof ModalManager !== 'undefined') {
            if (typeof renderSellForm === 'function') renderSellForm('Book');
            ModalManager.open('sellBookModal');
        }
    }
});

// === Block 40 ===
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const section = params.get('section');

    if (section) {
        setTimeout(() => {
            if (section === 'pyq' || section === 'notes' || section === 'assignments') {
                if (typeof openUnifiedModal === 'function') openUnifiedModal(section);
            }
            const fileUrl = params.get('file');
            if (fileUrl) {
                window.open(fileUrl, '_blank');
            }
        }, 500);
    }
});

// === Block 41 ===
document.addEventListener('DOMContentLoaded', () => {
    const menuInstallBtn = document.getElementById('menuInstallApp');
    if (menuInstallBtn) {
        menuInstallBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (typeof installPWA === 'function') {
                installPWA();
            }
        });
    }

    const popupInstallBtn = document.getElementById('pwa-install-btn');
    if (popupInstallBtn) {
        popupInstallBtn.onclick = () => {
            const popup = document.getElementById('pwa-install-popup');
            if (popup) {
                popup.style.display = 'none';
            }
            if (typeof installPWA === 'function') {
                installPWA();
            }
        };
    }
});

// === Block 42 ===
    document.addEventListener('DOMContentLoaded', () => {
        const input = document.querySelector('#thinkly-ai-hero textarea');
        const sendBtn = document.querySelector('#thinkly-ai-hero button[type="submit"]');

        sendBtn?.addEventListener('click', () => {
            setTimeout(() => {
                input?.focus();
            }, 50);
        });
    });



    document.addEventListener('contextmenu', (e) => {
        if (e.target.tagName === 'IMG' && e.target.closest('.image-gen-card')) {
            e.preventDefault();
            const img = e.target;
            const imageUrl = img.src;

            // Show loader
            const loader = document.createElement('div');
            loader.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,0.8);color:white;padding:20px;border-radius:10px;z-index:999999;';
            loader.innerHTML = '⏳ Saving Image...';
            document.body.appendChild(loader);

            // Download image
            fetch(imageUrl, { cache: 'force-cache' })
                .then(res => res.blob())
                .then(blob => {
                    const blobUrl = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = blobUrl;
                    link.download = `thinkly-ai-${Date.now()}.png`;
                    link.click();
                    URL.revokeObjectURL(blobUrl);

                    loader.innerHTML = '✅ Image Saved!';
                    setTimeout(() => document.body.removeChild(loader), 1500);
                })
                .catch(() => {
                    loader.innerHTML = '❌ Failed';
                    setTimeout(() => document.body.removeChild(loader), 1500);
                });
        }
    });

    const sellBookFormHandler = document.querySelector('#sellBookForm');
    if (sellBookFormHandler) {
        sellBookFormHandler.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Auth guard — listings rule requires request.auth != null + ownerUid
            const user = window.currentUser || (typeof auth !== 'undefined' && auth.currentUser);
            if (!user) {
                alert('Please log in to list your book.');
                return;
            }

            const listingDoc = {
                transactionType: 'paid sell book',
                bookTitle: document.querySelector('input[placeholder*="Quantum Physics"]')?.value || null,
                author: document.querySelector('input[placeholder*="R.P. Feynman"]')?.value || null,
                sellerName: document.querySelector('input[placeholder*="Your name"]')?.value || null,
                sellerPhone: document.querySelector('input[placeholder*="WhatsApp number"]')?.value || null,
                price: parseFloat(document.querySelector('input[placeholder*="₹"]')?.value) || 0,
                condition: document.querySelector('select')?.value || null,
                details: document.querySelector('textarea[placeholder*="Optional"]')?.value || null,
                status: 'Available',
                ownerUid: user.uid,
                userEmail: user.email,
                userName: user.displayName || user.email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            try {
                // Save to 'listings' (has Firestore rule) instead of non-existent 'sellBooks'
                await db.collection('listings').add(listingDoc);
                alert('✅ Book listing submitted successfully!');
                document.getElementById('sellBookModal')?.click();
            } catch (error) {
                console.error('Error:', error);
                alert('❌ Failed to submit. Please try again.');
            }
        });
    }

    const outOfStockModal = document.createElement('div');
    outOfStockModal.id = 'outOfStockModal';
    outOfStockModal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:999999;align-items:center;justify-content:center;';
    outOfStockModal.innerHTML = `
    <div style="background:white;padding:30px;border-radius:15px;max-width:450px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.2);">
        <h3 style="font-size:24px;margin-bottom:15px;color:#333;">📚 Out of Stock</h3>
        <p style="color:#666;margin-bottom:20px;line-height:1.6;">Thank you for your interest! We apologize, but this book is currently out of stock. We are working to restock it soon. Please wait and check back. Thank you for your patience!</p>
        <button onclick="document.getElementById('outOfStockModal').style.display='none'" style="background:#667eea;color:white;padding:12px 30px;border:none;border-radius:8px;cursor:pointer;font-weight:600;">OK</button>
    </div>
`;
    document.body.appendChild(outOfStockModal);

    // Track user flow: Bachelor of Science → Physical Science → Physics → Year
    let selectedDegree = '';
    let selectedStream = '';
    let selectedSubject = '';

    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', () => {
            const title = card.querySelector('h3, h2')?.textContent.trim();

            if (title?.includes('Bachelor of Science')) {
                selectedDegree = title;
            } else if (selectedDegree && (title?.includes('Physical Science') || title?.includes('Life Science'))) {
                selectedStream = title;
            } else if (selectedStream && title?.includes('Physics')) {
                selectedSubject = title;
            } else if (selectedSubject && (title?.includes('1st Year') || title?.includes('2nd Year') || title?.includes('3rd Year'))) {
                // Show out of stock modal
                outOfStockModal.style.display = 'flex';
                // Reset flow
                selectedDegree = '';
                selectedStream = '';
                selectedSubject = '';
            }
        });
    });

    if (window.location.pathname.includes('buy-books.html')) {
        const buyNowPopup = document.createElement('div');
        buyNowPopup.id = 'buyNowPopup';
        buyNowPopup.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:999999;align-items:center;justify-content:center;';
        buyNowPopup.innerHTML = `
        <div style="background:white;padding:30px;border-radius:15px;max-width:400px;text-align:center;">
            <h3 style="font-size:24px;margin-bottom:15px;">📚 Out of Stock</h3>
            <p style="color:#666;margin-bottom:20px;">This book is currently unavailable. Please check back later!</p>
            <button onclick="document.getElementById('buyNowPopup').style.display='none'" style="background:#667eea;color:white;padding:12px 30px;border:none;border-radius:8px;cursor:pointer;">Close</button>
        </div>
    `;
        document.body.appendChild(buyNowPopup);

        document.querySelectorAll('.buy-now, button[onclick*="placeOrder"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                buyNowPopup.style.display = 'flex';
            });
        });
    }

// === Block 43 ===
function openOutOfStockPopup() {
    document.getElementById("outOfStockPopup").classList.remove("hidden");
    document.getElementById("outOfStockPopup").classList.add("flex");
}

function closeOutOfStockPopup(event) {
    if (!event || event.target.id === 'outOfStockPopup') {
        document.getElementById("outOfStockPopup").classList.add("hidden");
        document.getElementById("outOfStockPopup").classList.remove("flex");
    }
}

// === Block 44 ===
// Exit confirmation logic (only on tab close, not reload)
window.exitAllowed = false;

// Exit confirmation disabled - users can navigate freely without popups


function confirmExit() {
    window.exitAllowed = true;
    document.getElementById('exitConfirmModal').classList.add('hidden');
    window.close();
}

function cancelExit() {
    const modal = document.getElementById('exitConfirmModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}
