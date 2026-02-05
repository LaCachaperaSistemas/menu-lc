# Configuración de Firebase para La Cachapera

Esta guía te ayudará a configurar Firebase para el panel de administración de La Cachapera.

## Índice

1. [Crear proyecto en Firebase](#1-crear-proyecto-en-firebase)
2. [Configurar Authentication](#2-configurar-authentication)
3. [Configurar Firestore Database](#3-configurar-firestore-database)
4. [Configurar Storage](#4-configurar-storage)
5. [Obtener credenciales](#5-obtener-credenciales)
6. [Configurar el proyecto](#6-configurar-el-proyecto)
7. [Migrar datos existentes](#7-migrar-datos-existentes)
8. [Habilitar Firebase en la carta pública](#8-habilitar-firebase-en-la-carta-pública)

---

## 1. Crear proyecto en Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Haz clic en **"Crear un proyecto"** (o "Add project")
3. Nombre del proyecto: `la-cachapera` (o el nombre que prefieras)
4. Desactiva Google Analytics (no es necesario para este proyecto)
5. Haz clic en **"Crear proyecto"**

---

## 2. Configurar Authentication

1. En el menú lateral, ve a **Build > Authentication**
2. Haz clic en **"Comenzar"**
3. En la pestaña **"Sign-in method"**, habilita **"Correo electrónico/contraseña"**
4. Guarda los cambios

### Crear usuario administrador

1. Ve a la pestaña **"Users"**
2. Haz clic en **"Agregar usuario"**
3. Introduce:
   - Email: `admin@lacachapera.es` (o el email que prefieras)
   - Contraseña: Una contraseña segura
4. Haz clic en **"Agregar usuario"**

---

## 3. Configurar Firestore Database

1. En el menú lateral, ve a **Build > Firestore Database**
2. Haz clic en **"Crear base de datos"**
3. Selecciona **"Comenzar en modo de producción"**
4. Selecciona la ubicación más cercana (ej: `europe-west1` para España)
5. Haz clic en **"Habilitar"**

### Configurar reglas de seguridad

Ve a la pestaña **"Reglas"** y reemplaza el contenido con:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Permitir lectura pública a productos, categorías, locales y config
    match /productos/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    match /categorias/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    match /locales/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    match /config/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Haz clic en **"Publicar"**.

---

## 4. Configurar Storage

1. En el menú lateral, ve a **Build > Storage**
2. Haz clic en **"Comenzar"**
3. Selecciona **"Comenzar en modo de producción"**
4. Selecciona la misma ubicación que Firestore
5. Haz clic en **"Listo"**

### Configurar reglas de Storage

Ve a la pestaña **"Reglas"** y reemplaza con:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Permitir lectura pública
    match /{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Haz clic en **"Publicar"**.

---

## 5. Obtener credenciales

1. Ve a **Configuración del proyecto** (icono de engranaje)
2. Desplázate hasta **"Tus apps"**
3. Haz clic en el icono de **Web** (`</>`)
4. Nombre de la app: `la-cachapera-web`
5. NO marques "Firebase Hosting"
6. Haz clic en **"Registrar app"**
7. Copia la configuración que aparece:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "la-cachapera.firebaseapp.com",
  projectId: "la-cachapera",
  storageBucket: "la-cachapera.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};
```

---

## 6. Configurar el proyecto

### 6.1 Configurar Panel Admin

Edita el archivo `admin/js/firebase-config.js` y reemplaza los valores:

```javascript
const firebaseConfig = {
    apiKey: "TU_API_KEY_AQUI",
    authDomain: "tu-proyecto.firebaseapp.com",
    projectId: "tu-proyecto",
    storageBucket: "tu-proyecto.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef123456"
};
```

### 6.2 Configurar Frontend Público (opcional)

Edita el archivo `js/firebase-config.js` con los mismos valores.

---

## 7. Migrar datos existentes

1. Abre el panel de administración: `admin/login.html`
2. Inicia sesión con el usuario que creaste
3. Ve a la sección **"Migrar Datos"** en el menú lateral
4. Haz clic en **"Verificar Estado"** para ver cuántos productos tienes
5. Haz clic en **"Iniciar Migración"**
6. Espera a que se complete (verás el progreso)

---

## 8. Habilitar Firebase en la carta pública

Una vez que hayas migrado los datos y verificado que todo funciona:

### 8.1 Editar index.html

Descomenta las líneas de Firebase en `index.html`:

```html
<!-- Cambiar de esto: -->
<!--
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"></script>
<script src="js/firebase-config.js"></script>
-->

<!-- A esto: -->
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"></script>
<script src="js/firebase-config.js"></script>
```

### 8.2 Habilitar USE_FIREBASE

Edita `js/firebase-config.js` y cambia:

```javascript
const USE_FIREBASE = true;  // Cambiar de false a true
```

---

## Estructura de datos en Firestore

### Colección: `productos`
```json
{
  "id": "entrantes-1",
  "name": {
    "es": "Tequeños Tradicionales",
    "en": "Traditional Tequeños",
    "ca": "Tequeños Tradicionals"
  },
  "price": 7.5,
  "description": {
    "es": "Descripción en español",
    "en": "English description",
    "ca": "Descripció en català"
  },
  "category": {
    "es": "entrantes",
    "en": "starters",
    "ca": "entrants"
  },
  "image": "https://...",
  "allergens": ["gluten", "lacteos"],
  "sauce": ["tartara"],
  "availability": {
    "general": true,
    "villarroel": true,
    "sagrada": true,
    "chueca": false,
    "poblenou": true,
    "sueca": true
  }
}
```

### Colección: `categorias`
```json
{
  "id": "entrantes",
  "name": {
    "es": "Entrantes",
    "en": "Starters",
    "ca": "Entrants"
  },
  "orden": 1
}
```

### Colección: `locales`
```json
{
  "id": "villarroel",
  "nombre": "Villarroel",
  "activo": true
}
```

### Documento: `config/general`
```json
{
  "banner": "https://...",
  "logo": "https://...",
  "imagesBaseUrl": "https://images.lacachapera.es/"
}
```

---

## Solución de problemas

### Error: "Permission denied"
- Verifica que hayas configurado las reglas de Firestore correctamente
- Asegúrate de estar autenticado en el panel admin

### Error: "Firebase not defined"
- Verifica que los scripts de Firebase estén cargados antes de `firebase-config.js`
- Comprueba que no haya errores de red al cargar los scripts

### Los cambios no se reflejan
- Verifica que `USE_FIREBASE` esté en `true`
- Comprueba la consola del navegador para ver errores
- Intenta recargar la página con Ctrl+Shift+R

### Error al subir imágenes
- Verifica que Firebase Storage esté configurado
- Comprueba las reglas de Storage
- Asegúrate de que el archivo no exceda el límite de tamaño

---

## Costos de Firebase

Firebase tiene un plan gratuito (Spark) que incluye:

| Recurso | Límite Gratuito |
|---------|-----------------|
| Firestore reads | 50,000/día |
| Firestore writes | 20,000/día |
| Firestore storage | 1 GB |
| Storage | 5 GB |
| Bandwidth | 1 GB/día |
| Authentication | Ilimitado |

Para un restaurante con tráfico moderado, el plan gratuito debería ser suficiente.

---

## Soporte

Si tienes problemas con la configuración, revisa:
- [Documentación de Firebase](https://firebase.google.com/docs)
- [Firebase Console](https://console.firebase.google.com/)
