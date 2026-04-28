// ============================================================
// BrightSmile Dental Clinic - Authentication Module
// ============================================================

const API_URL = localStorage.getItem('apiUrl') || 'http://localhost:5000/api';

// Login functionality
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const togglePassword = document.getElementById('togglePassword');
  const passwordInput = document.getElementById('password');

  // Toggle password visibility
  if (togglePassword && passwordInput) {
    togglePassword.addEventListener('click', () => {
      const type = passwordInput.type === 'password' ? 'text' : 'password';
      passwordInput.type = type;
    });
  }

  // Handle login
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;
      const errorMessage = document.getElementById('errorMessage');
      const btnText = document.getElementById('btnText');
      const btnLoader = document.getElementById('btnLoader');
      const loginBtn = document.getElementById('loginBtn');

      // Reset error
      if (errorMessage) errorMessage.classList.add('hidden');

      // Show loading
      if (btnText) btnText.classList.add('hidden');
      if (btnLoader) btnLoader.classList.remove('hidden');
      if (loginBtn) loginBtn.disabled = true;

      try {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
          // ✅ Correct structure from backend
          localStorage.setItem('token', data.token);
          localStorage.setItem('username', data.user.username);
          localStorage.setItem('loginTime', Date.now().toString());

          window.location.href = 'pages/dashboard.html';
        } else {
          if (errorMessage) {
            errorMessage.textContent = data.message || 'Invalid username or password';
            errorMessage.classList.remove('hidden');
          }
        }
      } catch (error) {
        if (errorMessage) {
          errorMessage.textContent = 'Connection error. Please try again.';
          errorMessage.classList.remove('hidden');
        }
      } finally {
        if (btnText) btnText.classList.remove('hidden');
        if (btnLoader) btnLoader.classList.add('hidden');
        if (loginBtn) loginBtn.disabled = false;
      }
    });
  }
});

// Check authentication status
function checkAuth() {
  const token = localStorage.getItem('token');
  const loginTime = localStorage.getItem('loginTime');

  if (!token) {
    window.location.href = '../index.html';
    return false;
  }

  // 6 hours session expiry
  const SESSION_DURATION = 6 * 60 * 60 * 1000;

  if (loginTime && (Date.now() - parseInt(loginTime)) > SESSION_DURATION) {
    logout();
    return false;
  }

  return true;
}

// Logout function
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('loginTime');
  window.location.href = '../index.html';
}

// API request helper
async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options?.headers
    }
  });

  if (response.status === 401) {
    logout();
    return null;
  }

  return response.json();
}

// Format helpers
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function formatTime(timeStr) {
  if (!timeStr) return '-';
  const [hours, minutes] = timeStr.split(':');
  const date = new Date();
  date.setHours(parseInt(hours), parseInt(minutes));
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'SAR'
  }).format(amount || 0);
}