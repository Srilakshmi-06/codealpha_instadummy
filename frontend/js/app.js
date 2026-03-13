document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const authView = document.getElementById('auth-view');
    const feedView = document.getElementById('feed-view');
    const exploreView = document.getElementById('explore-view');
    const notificationsView = document.getElementById('notifications-view');
    const profileView = document.getElementById('profile-view');
    
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const showSignup = document.getElementById('show-signup');
    const showLogin = document.getElementById('show-login');
    
    const postsContainer = document.getElementById('posts-container');
    const createPostBtn = document.getElementById('create-post-btn');
    const createModal = document.getElementById('create-modal');
    const closeModal = document.querySelector('.close-modal');
    const postForm = document.getElementById('post-form');
    const uploadArea = document.getElementById('upload-preview');
    const postImageInput = document.getElementById('post-image');

    const profileBtn = document.getElementById('profile-btn');
    const exploreBtn = document.getElementById('explore-btn');
    const notificationsBtn = document.getElementById('notifications-btn');
    const homeBtn = document.getElementById('home-btn');
    const logoBtn = document.getElementById('logo-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const searchInput = document.querySelector('.search-bar input');

    const editProfileBtn = document.getElementById('edit-profile-btn');
    const editModal = document.getElementById('edit-profile-modal');
    const closeEditModal = document.querySelector('.close-edit-modal');
    const editForm = document.getElementById('edit-profile-form');
    const editPicInput = document.getElementById('edit-profile-pic');
    const profilePicPreview = document.getElementById('profile-pic-preview');
    const followBtn = document.getElementById('follow-btn');

    // App State
    let currentUser = JSON.parse(localStorage.getItem('user')) || null;

    // --- Auth Logic ---
    const hideAllViews = () => {
        [authView, feedView, exploreView, notificationsView, profileView].forEach(v => v.classList.add('hidden'));
    };

    const updateUIForAuth = () => {
        if (currentUser) {
            hideAllViews();
            feedView.classList.remove('hidden');
            logoutBtn.classList.remove('hidden');
            loadFeed();
        } else {
            hideAllViews();
            authView.classList.remove('hidden');
            logoutBtn.classList.add('hidden');
        }
    };

    showSignup.onclick = () => {
        loginForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
    };

    showLogin.onclick = () => {
        signupForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
    };

    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const identifier = document.getElementById('login-id').value;
        const password = document.getElementById('login-pass').value;
        try {
            const data = await api.auth.login({ identifier, password });
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            updateUIForAuth();
        } catch (err) {
            alert(err.message);
        }
    };

    signupForm.onsubmit = async (e) => {
        e.preventDefault();
        const username = document.getElementById('signup-user').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-pass').value;
        try {
            const data = await api.auth.register({ username, email, password });
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            updateUIForAuth();
        } catch (err) {
            alert(err.message);
        }
    };

    logoutBtn.onclick = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        currentUser = null;
        updateUIForAuth();
    };

    // --- Feed Logic ---
    const loadFeed = async () => {
        try {
            const posts = await api.posts.getFeed();
            postsContainer.innerHTML = '';
            posts.forEach(post => {
                const postEl = document.createElement('div');
                postEl.className = 'post';
                postEl.innerHTML = `
                    <div class="post-header" style="cursor: pointer;">
                        <img class="post-user-pic" src="${post.profile_pic}" alt="${post.username}">
                        <span class="post-username" data-username="${post.username}">${post.username}</span>
                    </div>
                    <img class="post-image" src="${post.image_url}" alt="Post content">
                    <div class="post-actions">
                        <i class="${post.is_liked ? 'fas fa-heart active' : 'far fa-heart'}" data-id="${post.id}"></i>
                        <i class="far fa-comment comment-toggle-btn"></i>
                        <i class="far fa-paper-plane"></i>
                    </div>
                    <div class="post-likes">${post.like_count} likes</div>
                    <div class="post-caption">
                        <strong class="post-username" data-username="${post.username}" style="cursor: pointer;">${post.username}</strong> <span class="caption-text">${post.caption || ''}</span>
                    </div>
                    ${currentUser && currentUser.id === post.user_id ? `
                    <div class="post-owner-actions" style="padding: 0 16px 10px; display: flex; gap: 10px;">
                        <button class="edit-post-btn" style="font-size: 11px; background: none; border: 1px solid var(--border); padding: 2px 8px; cursor: pointer; border-radius: 4px;">Edit</button>
                        <button class="delete-post-btn" style="font-size: 11px; background: none; border: 1px solid #ed4956; color: #ed4956; padding: 2px 8px; cursor: pointer; border-radius: 4px;">Delete</button>
                    </div>
                    ` : ''}
                    <div class="comments-section hidden" id="comments-${post.id}">
                        <div class="comments-list"></div>
                        <div class="comment-input-container">
                            <input type="text" placeholder="Add a comment..." class="comment-input">
                            <button class="comment-post-btn">Post</button>
                        </div>
                    </div>
                    <div class="post-time">${new Date(post.created_at).toLocaleDateString()}</div>
                `;

                // Profile Navigation
                postEl.querySelectorAll('.post-username').forEach(el => {
                    el.onclick = () => loadProfile(el.dataset.username);
                });

                // Like interaction
                const likeBtn = postEl.querySelector('.fa-heart');
                likeBtn.onclick = async () => {
                    const res = await api.posts.like(post.id);
                    likeBtn.className = res.liked ? 'fas fa-heart active' : 'far fa-heart';
                    const likesCount = postEl.querySelector('.post-likes');
                    const currentCount = parseInt(likesCount.innerText);
                    likesCount.innerText = `${res.liked ? currentCount + 1 : currentCount - 1} likes`;
                };

                // Comment interaction
                const commentBtn = postEl.querySelector('.comment-toggle-btn');
                const commentsSection = postEl.querySelector('.comments-section');
                const commentsList = postEl.querySelector('.comments-list');
                const commentInput = postEl.querySelector('.comment-input');
                const commentPostBtn = postEl.querySelector('.comment-post-btn');

                commentBtn.onclick = async () => {
                    commentsSection.classList.toggle('hidden');
                    if (!commentsSection.classList.contains('hidden')) {
                        const comments = await api.posts.getComments(post.id);
                        commentsList.innerHTML = comments.map(c => `
                            <div class="comment-item">
                                <strong>${c.username}</strong> ${c.content}
                            </div>
                        `).join('');
                    }
                };

                commentPostBtn.onclick = async () => {
                    const content = commentInput.value.trim();
                    if (!content) return;
                    try {
                        const newComment = await api.posts.addComment(post.id, content);
                        const comEl = document.createElement('div');
                        comEl.className = 'comment-item';
                        comEl.innerHTML = `<strong>${newComment.username}</strong> ${newComment.content}`;
                        commentsList.appendChild(comEl);
                        commentInput.value = '';
                    } catch (err) { alert(err.message); }
                };

                // Post Owner interactions
                if (currentUser && currentUser.id === post.user_id) {
                    const editBtn = postEl.querySelector('.edit-post-btn');
                    const deleteBtn = postEl.querySelector('.delete-post-btn');
                    const captionText = postEl.querySelector('.caption-text');

                    editBtn.onclick = async () => {
                        console.log('Editing post:', post.id);
                        const newCaption = prompt("Edit your caption:", captionText.innerText);
                        if (newCaption !== null) {
                            try {
                                await api.posts.update(post.id, newCaption);
                                captionText.innerText = newCaption;
                            } catch (err) { 
                                console.error('Edit failed:', err);
                                alert(err.message); 
                            }
                        }
                    };

                    deleteBtn.onclick = async () => {
                        console.log('Deleting post:', post.id);
                        if (confirm("Are you sure you want to delete this post?")) {
                            try {
                                await api.posts.delete(post.id);
                                postEl.remove();
                            } catch (err) { 
                                console.error('Delete failed:', err);
                                alert(err.message); 
                            }
                        }
                    };
                }

                postsContainer.appendChild(postEl);
            });
        } catch (err) {
            console.error(err);
        }
    };

    // --- Explore Logic ---
    const loadExplore = async () => {
        try {
            const posts = await api.posts.getFeed();
            hideAllViews();
            exploreView.classList.remove('hidden');
            const grid = document.getElementById('explore-posts');
            grid.innerHTML = '';
            posts.forEach(post => {
                const item = document.createElement('div');
                item.className = 'grid-item';
                item.innerHTML = `<img src="${post.image_url}" alt="Post">`;
                item.onclick = () => {
                    // In a full app, this would open a single post view
                    // For now, let's just go to the user's profile
                    loadProfile(post.username);
                };
                grid.appendChild(item);
            });
        } catch (err) { console.error(err); }
    };

    // --- Notifications Logic ---
    const loadNotifications = () => {
        hideAllViews();
        notificationsView.classList.remove('hidden');
        // This is a placeholder as the backend doesn't have a notifications table yet
        // But we show the UI as requested
    };

    // --- Profile Logic ---
    const loadProfile = async (username) => {
        try {
            const data = await api.users.getProfile(username);
            hideAllViews();
            profileView.classList.remove('hidden');

            document.getElementById('profile-username').innerText = data.user.username;
            document.getElementById('profile-pic').src = data.user.profile_pic;
            document.getElementById('profile-bio-text').innerText = data.user.bio || 'No bio yet.';
            document.getElementById('post-count').innerText = data.posts.length;
            document.getElementById('follower-count').innerText = data.followers;
            document.getElementById('following-count').innerText = data.following;

            // Show/Hide buttons based on ownership and target user
            if (currentUser && currentUser.username === username) {
                editProfileBtn.classList.remove('hidden');
                followBtn.classList.add('hidden');
            } else if (currentUser) {
                editProfileBtn.classList.add('hidden');
                followBtn.classList.remove('hidden');
                
                // Set initial follow button state
                followBtn.innerText = data.isFollowing ? 'Unfollow' : 'Follow';
                followBtn.className = data.isFollowing ? 'btn-secondary' : 'btn-primary';

                followBtn.onclick = async () => {
                    const res = await api.users.follow(data.user.id);
                    followBtn.innerText = res.followed ? 'Unfollow' : 'Follow';
                    followBtn.className = res.followed ? 'btn-secondary' : 'btn-primary';
                    // Update count
                    const countEl = document.getElementById('follower-count');
                    countEl.innerText = parseInt(countEl.innerText) + (res.followed ? 1 : -1);
                };
            }

            const grid = document.getElementById('profile-posts');
            grid.innerHTML = '';
            data.posts.forEach(post => {
                const item = document.createElement('div');
                item.className = 'grid-item';
                item.innerHTML = `<img src="${post.image_url}" alt="Post">`;
                grid.appendChild(item);
            });
        } catch (err) {
            alert(err.message);
        }
    };

    // --- Navigation ---
    homeBtn.onclick = (e) => {
        e.preventDefault();
        hideAllViews();
        feedView.classList.remove('hidden');
        loadFeed();
    };

    logoBtn.onclick = homeBtn.onclick;

    exploreBtn.onclick = (e) => {
        e.preventDefault();
        loadExplore();
    };

    notificationsBtn.onclick = (e) => {
        e.preventDefault();
        loadNotifications();
    };

    profileBtn.onclick = (e) => {
        e.preventDefault();
        if (currentUser) loadProfile(currentUser.username);
    };

    // --- Edit Profile Logic ---
    editProfileBtn.onclick = () => {
        document.getElementById('edit-bio').value = currentUser.bio || '';
        editModal.classList.remove('hidden');
    };

    closeEditModal.onclick = () => editModal.classList.add('hidden');

    profilePicPreview.onclick = () => editPicInput.click();

    editPicInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (re) => {
                profilePicPreview.innerHTML = `<img src="${re.target.result}" style="width:80px; height:80px; border-radius:50%; object-fit:cover;">`;
            };
            reader.readAsDataURL(file);
        }
    };

    editForm.onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        if (editPicInput.files[0]) formData.append('profile_pic', editPicInput.files[0]);
        formData.append('bio', document.getElementById('edit-bio').value);

        try {
            const res = await api.users.updateProfile(formData);
            currentUser = res.user;
            localStorage.setItem('user', JSON.stringify(currentUser));
            editModal.classList.add('hidden');
            loadProfile(currentUser.username);
        } catch (err) { alert(err.message); }
    };

    // --- Search Logic ---
    searchInput.onkeypress = (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if (query) {
                loadProfile(query);
                searchInput.value = '';
            }
        }
    };

    // --- Create Post Logic ---
    createPostBtn.onclick = () => createModal.classList.remove('hidden');
    closeModal.onclick = () => createModal.classList.add('hidden');
    window.onclick = (e) => { if (e.target == createModal) closeModal.onclick(); };

    uploadArea.onclick = () => postImageInput.click();
    postImageInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (re) => {
                uploadArea.innerHTML = `<img src="${re.target.result}" style="width:100%; border-radius:8px;">`;
            };
            reader.readAsDataURL(file);
        }
    };

    postForm.onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('image', postImageInput.files[0]);
        formData.append('caption', document.getElementById('post-caption').value);

        try {
            await api.posts.create(formData);
            closeModal.onclick();
            loadFeed();
            postForm.reset();
            uploadArea.innerHTML = '<i class="fas fa-cloud-upload-alt"></i><p>Select photo</p>';
        } catch (err) {
            alert(err.message);
        }
    };

    // Initial Load
    updateUIForAuth();
});
