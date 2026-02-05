// Módulo de Autenticación para Panel Admin

document.addEventListener('DOMContentLoaded', function() {
    // Verificar si ya está autenticado
    auth.onAuthStateChanged((user) => {
        if (user) {
            // Usuario autenticado, redirigir al panel
            window.location.href = 'index.html';
        }
    });

    // Manejar formulario de login
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Toggle visibilidad de contraseña
    const togglePassword = document.getElementById('toggle-password');
    if (togglePassword) {
        togglePassword.addEventListener('click', togglePasswordVisibility);
    }

    // Recuperar contraseña
    const forgotPassword = document.getElementById('forgot-password');
    if (forgotPassword) {
        forgotPassword.addEventListener('click', handleForgotPassword);
    }
});

async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const loginBtn = document.getElementById('login-btn');
    const errorDiv = document.getElementById('login-error');

    // Mostrar estado de carga
    setButtonLoading(loginBtn, true);
    hideError(errorDiv);

    try {
        await auth.signInWithEmailAndPassword(email, password);
        // La redirección se maneja en onAuthStateChanged
    } catch (error) {
        console.error('Error de login:', error);
        showError(errorDiv, getErrorMessage(error.code));
        setButtonLoading(loginBtn, false);
    }
}

function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const eyeIcon = this.querySelector('.eye-icon');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.innerHTML = `
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        `;
    } else {
        passwordInput.type = 'password';
        eyeIcon.innerHTML = `
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        `;
    }
}

async function handleForgotPassword(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const errorDiv = document.getElementById('login-error');

    if (!email) {
        showError(errorDiv, 'Ingresa tu correo electrónico primero');
        return;
    }

    try {
        await auth.sendPasswordResetEmail(email);
        errorDiv.style.display = 'block';
        errorDiv.className = 'success-message';
        errorDiv.textContent = 'Se ha enviado un correo para restablecer tu contraseña';
    } catch (error) {
        showError(errorDiv, getErrorMessage(error.code));
    }
}

function setButtonLoading(button, loading) {
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');

    if (loading) {
        button.disabled = true;
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-flex';
    } else {
        button.disabled = false;
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
    }
}

function showError(element, message) {
    element.style.display = 'block';
    element.className = 'error-message';
    element.textContent = message;
}

function hideError(element) {
    element.style.display = 'none';
}

function getErrorMessage(errorCode) {
    const messages = {
        'auth/invalid-email': 'El correo electrónico no es válido',
        'auth/user-disabled': 'Esta cuenta ha sido deshabilitada',
        'auth/user-not-found': 'No existe una cuenta con este correo',
        'auth/wrong-password': 'Contraseña incorrecta',
        'auth/too-many-requests': 'Demasiados intentos. Intenta más tarde',
        'auth/network-request-failed': 'Error de conexión. Verifica tu internet',
        'auth/invalid-credential': 'Credenciales inválidas'
    };
    return messages[errorCode] || 'Error al iniciar sesión. Intenta de nuevo';
}

// Función para cerrar sesión (usada en el panel)
async function logout() {
    try {
        await auth.signOut();
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
}

// Verificar autenticación en páginas protegidas
function checkAuth() {
    return new Promise((resolve, reject) => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            unsubscribe();
            if (user) {
                resolve(user);
            } else {
                window.location.href = 'login.html';
                reject('No autenticado');
            }
        });
    });
}

window.logout = logout;
window.checkAuth = checkAuth;
