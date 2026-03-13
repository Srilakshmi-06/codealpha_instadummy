const API_URL = '/api';

const api = {
    async request(endpoint, method = 'GET', body = null, isFormData = false) {
        const headers = {};
        const token = localStorage.getItem('token');
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        if (!isFormData) {
            headers['Content-Type'] = 'application/json';
        }

        const options = {
            method,
            headers
        };

        if (body) {
            options.body = isFormData ? body : JSON.stringify(body);
        }

        try {
            const response = await fetch(`${API_URL}${endpoint}`, options);
            const contentType = response.headers.get("content-type");
            
            let data;
            if (contentType && contentType.includes("application/json")) {
                data = await response.json();
            } else {
                const text = await response.text();
                console.error('Non-JSON response received:', text);
                throw new Error(`Expected JSON but received ${contentType || 'nothing'}. View console for details.`);
            }

            if (!response.ok) throw new Error(data.error || 'Something went wrong');
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    auth: {
        login: (credentials) => api.request('/auth/login', 'POST', credentials),
        register: (userData) => api.request('/auth/register', 'POST', userData)
    },

    posts: {
        getFeed: () => api.request('/posts/feed'),
        create: (formData) => api.request('/posts', 'POST', formData, true),
        like: (postId) => api.request(`/posts/${postId}/like`, 'POST'),
        addComment: (postId, content) => api.request(`/posts/${postId}/comment`, 'POST', { content }),
        getComments: (postId) => api.request(`/posts/${postId}/comments`),
        update: (postId, caption) => api.request(`/posts/${postId}`, 'PUT', { caption }),
        delete: (postId) => api.request(`/posts/${postId}`, 'DELETE')
    },

    users: {
        getProfile: (username) => api.request(`/users/${username}`),
        follow: (userId) => api.request(`/users/${userId}/follow`, 'POST'),
        updateProfile: (formData) => api.request('/users/update', 'POST', formData, true)
    }
};
