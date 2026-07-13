

const IMGBB_API_KEY = '7740444a09923655d1840d4073a36378';

/**
 * Main setup function — attaches change listener to file input
 */
function setupImgbbUpload({ inputEl, wrapperEl, hiddenInputEl, submitBtn, onSuccess, onError }) {
    if (!inputEl || !wrapperEl) return;

    // Reset previous listener
    const newInput = inputEl.cloneNode(true);
    inputEl.parentNode.replaceChild(newInput, inputEl);
    inputEl = newInput;

    inputEl.addEventListener('change', async function () {
        const file = this.files[0];
        if (!file) return;

        // Validation
        if (!file.type.startsWith('image/')) {
            showUploadError(wrapperEl, 'Please select an image file.', submitBtn);
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            showUploadError(wrapperEl, 'Image too large (max 10 MB). Choose another.', submitBtn);
            return;
        }

        // Disable submit button while uploading
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.dataset.imgbbUploading = '1';
        }
        if (hiddenInputEl) hiddenInputEl.value = '';

        // Read file → show preview immediately
        const reader = new FileReader();
        reader.onload = (e) => showUploadUI(wrapperEl, e.target.result);
        reader.readAsDataURL(file);

        // Upload with real XHR progress
        try {
            const url = await uploadWithProgress(file, wrapperEl);
            if (hiddenInputEl) hiddenInputEl.value = url;
            showUploadSuccess(wrapperEl, url);
            if (submitBtn) {
                submitBtn.disabled = false;
                delete submitBtn.dataset.imgbbUploading;
            }
            if (onSuccess) onSuccess(url);
        } catch (err) {
            console.error('[ImgBB] Upload failed:', err);
            showUploadError(wrapperEl, 'Upload failed — tap to retry.', submitBtn);
            if (onError) onError(err);
        }
    });
}

/**
 * Upload via XMLHttpRequest so we get real upload progress events
 */
function uploadWithProgress(file, wrapperEl) {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('image', file);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, true);

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                // Max 90% during transfer; 100% after server confirms
                const pct = Math.min(90, Math.round((e.loaded / e.total) * 90));
                updateProgress(wrapperEl, pct);
            }
        };

        xhr.onload = () => {
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        updateProgress(wrapperEl, 100);
                        resolve(data.data.url);
                    } else {
                        reject(new Error('ImgBB: ' + JSON.stringify(data.error)));
                    }
                } catch (parseErr) {
                    reject(parseErr);
                }
            } else {
                reject(new Error('HTTP ' + xhr.status));
            }
        };

        xhr.onerror = () => reject(new Error('Network error'));
        xhr.ontimeout = () => reject(new Error('Request timed out'));
        xhr.timeout = 60000;
        xhr.send(formData);
    });
}

// ─── UI Helpers ────────────────────────────────────────────────────

function showUploadUI(wrapperEl, previewSrc) {
    wrapperEl.innerHTML = `
        <div class="imgbb-upload-card" style="border-radius:14px;overflow:hidden;background:#f9fafb;border:1.5px solid #e5e7eb;">
            <div style="position:relative;">
                <img src="${previewSrc}" alt="Preview"
                     style="width:100%;max-height:200px;object-fit:cover;display:block;
                            opacity:0;transform:scale(0.96);
                            transition:opacity 0.35s ease,transform 0.35s ease;"
                     onload="this.style.opacity='1';this.style.transform='scale(1)'">
                <div class="imgbb-badge"
                     style="position:absolute;top:10px;right:10px;
                            background:rgba(0,0,0,0.55);color:#fff;
                            font-size:11px;font-weight:700;padding:4px 10px;
                            border-radius:20px;backdrop-filter:blur(6px);
                            transition:background 0.4s;">
                    <svg style="display:inline;vertical-align:-2px;margin-right:4px;" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="23 4 13 14 9 10 1 18"/></svg>
                    Uploading…
                </div>
            </div>
            <div style="padding:10px 14px 13px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                    <span class="imgbb-label" style="font-size:12px;font-weight:600;color:#4b5563;">Uploading photo…</span>
                    <span class="imgbb-pct" style="font-size:12px;font-weight:700;color:#2563eb;">0%</span>
                </div>
                <div style="height:5px;background:#e5e7eb;border-radius:99px;overflow:hidden;">
                    <div class="imgbb-bar"
                         style="height:100%;width:0%;border-radius:99px;
                                background:linear-gradient(90deg,#60a5fa,#2563eb);
                                transition:width 0.3s ease;"></div>
                </div>
            </div>
        </div>`;
}

function updateProgress(wrapperEl, pct) {
    const bar   = wrapperEl.querySelector('.imgbb-bar');
    const pctEl = wrapperEl.querySelector('.imgbb-pct');
    const label = wrapperEl.querySelector('.imgbb-label');
    if (bar)   bar.style.width  = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
    if (label && pct >= 100) label.textContent = 'Processing…';
}

function showUploadSuccess(wrapperEl, url) {
    const badge = wrapperEl.querySelector('.imgbb-badge');
    const label = wrapperEl.querySelector('.imgbb-label');
    const pctEl = wrapperEl.querySelector('.imgbb-pct');
    const bar   = wrapperEl.querySelector('.imgbb-bar');
    const img   = wrapperEl.querySelector('img');

    if (badge) {
        badge.style.background = 'rgba(5,150,105,0.88)';
        badge.innerHTML = `
            <svg style="display:inline;vertical-align:-2px;margin-right:4px;" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><polyline points="20 6 9 17 4 12"/></svg>
            Uploaded ✓`;
    }
    if (label) { label.textContent = 'Upload complete!'; label.style.color = '#059669'; }
    if (pctEl) { pctEl.textContent = '100%'; pctEl.style.color = '#059669'; }
    if (bar)   { bar.style.background = 'linear-gradient(90deg,#34d399,#059669)'; }
    if (img)   img.src = url; // swap to hosted CDN URL
}

function showUploadError(wrapperEl, message, submitBtn) {
    if (submitBtn) { submitBtn.disabled = false; delete submitBtn.dataset.imgbbUploading; }
    wrapperEl.innerHTML = `
        <div class="imgbb-error-zone"
             style="border:2px dashed #fca5a5;border-radius:14px;padding:22px;
                    text-align:center;background:#fff5f5;cursor:pointer;"
             onclick="this.closest('[data-imgbb-zone]').querySelector('input[type=file]').click()">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2" style="margin:0 auto 8px;display:block;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            <div style="color:#dc2626;font-size:13px;font-weight:700;margin-bottom:4px;">${message}</div>
            <div style="color:#f87171;font-size:11px;font-weight:600;">Tap to choose another photo</div>
        </div>`;
}

// ─── Auto-init on DOM ready ─────────────────────────────────────────

function autoInitImgbbUploads() {
    document.querySelectorAll('[data-imgbb-upload]').forEach(inputEl => {
        const wrapperId   = inputEl.getAttribute('data-imgbb-wrapper');
        const hiddenId    = inputEl.getAttribute('data-imgbb-hidden');
        const wrapperEl   = wrapperId ? document.getElementById(wrapperId) : null;
        const hiddenInputEl = hiddenId ? document.getElementById(hiddenId) : null;
        const form        = inputEl.closest('form');
        const submitBtn   = form ? (form.querySelector('[type="submit"]') || document.querySelector(`[form="${form.id}"]`)) : null;

        if (wrapperEl) {
            // Mark wrapper for retry click target
            wrapperEl.setAttribute('data-imgbb-zone', '1');
            setupImgbbUpload({ inputEl, wrapperEl, hiddenInputEl, submitBtn });
        }
    });
}

// Expose globally for dynamic forms (e.g. renderSellForm in index.html calls this)
window.setupImgbbUpload  = setupImgbbUpload;
window.autoInitImgbbUploads = autoInitImgbbUploads;

document.addEventListener('DOMContentLoaded', autoInitImgbbUploads);
