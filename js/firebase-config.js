// Configuración de Firebase para La Cachapera - Frontend Público
// IMPORTANTE: Reemplaza estos valores con los de tu proyecto Firebase

const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "tu-proyecto.firebaseapp.com",
    projectId: "tu-proyecto",
    storageBucket: "tu-proyecto.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef123456"
};

// Variable para controlar si usar Firebase o JSON local
// Cambiar a true cuando Firebase esté configurado
const USE_FIREBASE = false;

// Inicializar Firebase solo si está habilitado
let db = null;
if (USE_FIREBASE && typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();

    // Habilitar persistencia offline
    db.enablePersistence().catch((err) => {
        console.warn('Persistencia offline no disponible:', err.code);
    });
}

// Exportar para uso global
window.firebaseDb = db;
window.USE_FIREBASE = USE_FIREBASE;
