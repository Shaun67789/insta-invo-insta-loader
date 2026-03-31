document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const authStatusIndicator = document.getElementById('authStatusIndicator');
    const authStatusDot = authStatusIndicator.querySelector('.dot');
    
    // Auth Section
    const authSection = document.getElementById('authSection');
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const loginLoader = document.getElementById('loginLoader');
    const loginMsg = document.getElementById('loginMsg');
    
    // Tools Section
    const toolsSection = document.getElementById('toolsSection');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    // Action Buttons
    const fetchProfileBtn = document.getElementById('fetchProfileBtn');
    const fetchStoriesBtn = document.getElementById('fetchStoriesBtn');
    const fetchMediaBtn = document.getElementById('fetchMediaBtn');

    // Result Areas
    const profileResult = document.getElementById('profileResult');
    const storiesResult = document.getElementById('storiesResult');
    const mediaResult = document.getElementById('mediaResult');

    // --- Initial Check ---
    checkAuthStatus();

    async function checkAuthStatus() {
        try {
            const res = await fetch('/api/auth/status');
            const data = await res.json();
            
            if (data.logged_in) {
                setOnlineStatus();
            } else {
                setOfflineStatus();
            }
        } catch (e) {
            console.error("Auth check failed", e);
            setOfflineStatus();
        }
    }

    function setOnlineStatus() {
        authStatusDot.className = 'dot online';
        authStatusIndicator.innerHTML = '<span class="dot online"></span> Authenticated';
        authSection.classList.add('hidden');
        toolsSection.classList.remove('hidden');
    }

    function setOfflineStatus() {
        authStatusDot.className = 'dot offline';
        authStatusIndicator.innerHTML = '<span class="dot offline"></span> Not Logged In';
        authSection.classList.remove('hidden');
        toolsSection.classList.add('hidden');
    }

    // --- Login Form ---
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('ig_username').value;
        const password = document.getElementById('ig_password').value;
        
        // UI Loading
        loginBtn.querySelector('.btn-text').textContent = 'Authenticating...';
        loginLoader.classList.remove('hidden');
        loginMsg.className = 'msg-box hidden';

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await res.json();
            
            if (res.ok && data.status === 'success') {
                showMsg(loginMsg, data.message, 'success');
                setTimeout(() => {
                    setOnlineStatus();
                }, 1500);
            } else {
                showMsg(loginMsg, data.detail || data.message || "Login failed", 'error');
            }
        } catch (error) {
            showMsg(loginMsg, "Network error. Server might be down.", 'error');
        } finally {
            loginBtn.querySelector('.btn-text').textContent = 'Authenticate Securely';
            loginLoader.classList.add('hidden');
        }
    });

    // --- Tab Switching ---
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active from all
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.add('hidden'));

            // Set active to clicked
            btn.classList.add('active');
            const target = btn.getAttribute('data-target');
            document.getElementById(target).classList.remove('hidden');
        });
    });

    // --- Fetch Profile ---
    fetchProfileBtn.addEventListener('click', async () => {
        const username = document.getElementById('target_username').value.trim();
        if (!username) return alert("Please enter a username.");
        
        showLoader(profileResult);
        
        try {
            const res = await fetch(`/api/profile/${username}`);
            const json = await res.json();
            
            if (res.ok && json.status === 'success') {
                const p = json.data;
                profileResult.innerHTML = `
                    <div class="profile-card">
                        <img src="${p.profile_pic_url}" alt="Profile Picture">
                        <div class="profile-details">
                            <h3>@${p.username} 
                                ${p.is_verified ? '<i class="fa-solid fa-circle-check" style="color:#1DA1F2; font-size:1.2rem;"></i>' : ''}
                                ${p.is_private ? '<span class="badge" style="background:#f85149;"><i class="fa-solid fa-lock"></i> Private</span>' : ''}
                            </h3>
                            <div style="font-weight:600; font-size:1.1rem; color:#fff;">${p.full_name}</div>
                            
                            <div class="profile-stats">
                                <div class="stat"><strong>${formatNumber(p.mediacount)}</strong> Posts</div>
                                <div class="stat"><strong>${formatNumber(p.followers)}</strong> Followers</div>
                                <div class="stat"><strong>${formatNumber(p.followees)}</strong> Following</div>
                            </div>
                            
                            <div class="bio">${p.biography ? p.biography.replace(/\n/g, '<br>') : 'No biography available.'}</div>
                            ${p.external_url ? `<a href="${p.external_url}" target="_blank" style="color:var(--accent); text-decoration:none; display:inline-block; margin-top:10px;"><i class="fa-solid fa-link"></i> ${p.external_url}</a>` : ''}
                        </div>
                    </div>
                `;
            } else {
                profileResult.innerHTML = `<div class="msg-box error">${json.detail || json.message || "Error fetching profile."}</div>`;
            }
        } catch (e) {
            profileResult.innerHTML = `<div class="msg-box error">Network error occurred.</div>`;
        }
    });

    // --- Fetch Stories ---
    fetchStoriesBtn.addEventListener('click', async () => {
        const username = document.getElementById('story_target_username').value.trim();
        if (!username) return alert("Please enter a username.");
        
        showLoader(storiesResult);
        storiesResult.className = 'result-area'; // reset layout class
        
        try {
            const res = await fetch(`/api/stories/${username}`);
            const json = await res.json();
            
            if (res.ok && json.status === 'success') {
                const stories = json.data;
                
                if (stories.length === 0) {
                    storiesResult.innerHTML = `<div class="msg-box success" style="width:100%">${json.message}</div>`;
                    return;
                }
                
                storiesResult.className = 'result-area grids';
                let html = '';
                
                stories.forEach(s => {
                    const mediaTag = s.is_video 
                        ? `<video src="${s.url}" controls></video>`
                        : `<img src="${s.url}" alt="Story">`;
                        
                    html += `
                        <div class="media-card">
                            ${mediaTag}
                            <div class="overlay">
                                <a href="${s.url}" target="_blank" class="dl-btn" download><i class="fa-solid fa-cloud-arrow-down"></i> Download</a>
                            </div>
                        </div>
                    `;
                });
                
                storiesResult.innerHTML = html;

            } else {
                storiesResult.innerHTML = `<div class="msg-box error">${json.detail || json.message || "Error fetching stories."}</div>`;
            }
        } catch (e) {
            storiesResult.innerHTML = `<div class="msg-box error">Network error occurred.</div>`;
        }
    });

    // --- Fetch Media ---
    fetchMediaBtn.addEventListener('click', async () => {
        const url = document.getElementById('post_url').value.trim();
        if (!url) return alert("Please enter an Instagram post/reel URL.");
        
        showLoader(mediaResult);
        mediaResult.className = 'result-area'; // reset
        
        try {
            const res = await fetch(`/api/download?url=${encodeURIComponent(url)}`);
            const json = await res.json();
            
            if (res.ok && json.status === 'success') {
                const data = json.data;
                const mediaItems = data.media;
                
                let captionHtml = data.caption ? `<div class="bio" style="margin-bottom:20px; padding:15px; background:rgba(255,255,255,0.05); border-radius:8px;">${data.caption.replace(/\n/g, '<br>')}</div>` : '';
                
                let gridsHtml = '<div class="grids">';
                mediaItems.forEach(m => {
                    const tag = m.is_video 
                        ? `<video src="${m.url}" controls></video>`
                        : `<img src="${m.url}" alt="Media">`;
                        
                    gridsHtml += `
                        <div class="media-card">
                            ${tag}
                            <div class="overlay">
                                <a href="${m.url}" target="_blank" class="dl-btn" download><i class="fa-solid fa-cloud-arrow-down"></i> Download</a>
                            </div>
                        </div>
                    `;
                });
                gridsHtml += '</div>';

                mediaResult.innerHTML = `
                    <h3 style="margin-top:0; color:var(--text-primary);"><i class="fa-solid fa-user-circle"></i> @${data.owner}'s post</h3>
                    <div class="profile-stats" style="margin-bottom:20px;">
                        <span style="margin-right:15px"><i class="fa-solid fa-heart" style="color:#f91880"></i> ${formatNumber(data.likes)}</span>
                    </div>
                    ${captionHtml}
                    ${gridsHtml}
                `;

            } else {
                mediaResult.innerHTML = `<div class="msg-box error">${json.detail || json.message || "Error fetching media. Ensure the link is public and correct."}</div>`;
            }
        } catch (e) {
            mediaResult.innerHTML = `<div class="msg-box error">Network error occurred.</div>`;
        }
    });

    // --- Helpers ---
    function showMsg(el, text, type) {
        el.textContent = text;
        el.className = `msg-box ${type}`;
    }

    function showLoader(container) {
        container.innerHTML = `<div class="loader-centered"><i class="fa-solid fa-spinner fa-spin"></i></div>`;
    }

    function formatNumber(num) {
        if (!num) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    }

});
