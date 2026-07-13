// --- GLOBAL FIREBASE INITIALIZATION ---
// This file is loaded with `defer` so it executes AFTER all Firebase SDK scripts
// have loaded, but BEFORE DOMContentLoaded fires — safe for all inline code.

const firebaseConfig = {
    apiKey: "AIzaSyDUPekN9JiKAPi157pPM-Eft0g1a0sYiR0",
    authDomain: "nexbookx.firebaseapp.com",
    projectId: "nexbookx",
    storageBucket: "nexbookx.firebasestorage.app",
    messagingSenderId: "236199659180",
    appId: "1:236199659180:web:65f53382fcd232a2aa8109",
    measurementId: "G-VVSGG5W95E"
};

// Use window.* so these are accessible as globals from all other scripts
window.app = firebase.initializeApp(firebaseConfig);
window.db = firebase.firestore();

// 🔥 CRITICAL: Enable Firestore Offline Persistence
window.db.enablePersistence({ synchronizeTabs: true })
    .then(() => {
        console.log('✅ Firestore offline persistence enabled');
    })
    .catch((err) => {
        if (err.code === 'failed-precondition') {
            console.warn('⚠️ Multiple tabs open, persistence enabled in first tab only');
        } else if (err.code === 'unimplemented') {
            console.warn('⚠️ Browser does not support offline persistence');
        } else {
            console.error('❌ Persistence error:', err);
        }
    });
