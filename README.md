# Kanban Tutorial (Premium)

Aplicación web para gestionar una pizarra interactiva Kanban estructurada con un **Frontend en Vanilla JS (HTML/CSS/JS puros)** y un **Backend Asistido en Supabase (PostgreSQL + Auth)**. Incluye diseño "Glassmorphism" responsivo, métricas de retención, modo local (offline/invitado) integrado y configuración automatizada para despliegue en Netlify.

## Indice
- [Arquitectura](#arquitectura)
- [Requisitos](#requisitos)
- [Variables de entorno principales](#variables-de-entorno-principales)
- [Inicio rápido (Uso Local)](#inicio-rápido-uso-local)
- [Documentación de la API](#documentación-de-la-api)
- [Desarrollo Local (Offline Mode)](#desarrollo-local-offline-mode)
- [Desarrollo Local (Supabase Cloud)](#desarrollo-local-supabase-cloud)
- [Estructura del proyecto](#estructura-del-proyecto)
- [CI/CD (Netlify Automático)](#cicd-netlify-automático)

## Arquitectura

- **Frontend**: Vanilla JavaScript + HTML5 + CSS3 Nativo (Sin React/Vue).
- **Backend**: SDK Nativo de Supabase.
- **Base de datos**: PostgreSQL (Vía Supabase REST API).
- **Almacenamiento Local**: LocalStorage (con límite preconfigurado estricto de seguridad de 5MB).

## Requisitos

- **Cualquier Navegador web moderno** (Chrome, Firefox, Safari).
- *(Opcional)* Entorno Live Server para pruebas locales de CORS.

## Variables de entorno principales

Para conectar tu instancia pública con la base de datos en la nube. Puedes declararlas en el entorno de tu plataforma de servidor (Netlify/Render) o agregarlas en un `.env` personal:

### Backend (Supabase)

- `SUPABASE_URL`: Enlace de conexión seguro al proyecto (Ej. `https://xxx.supabase.co`).
- `SUPABASE_ANON_KEY`: Llave pública y anónima para permitir la inicialización e interacción desde el cliente web.

## Inicio rápido (Uso Local)

El proyecto es estático, por ende no requiere inicialización de node ni compiladores.

1. Clona el repositorio a tu máquina.
2. Abre el archivo `index.html` en tu navegador, o utiliza un `Live Server`.
3. Inicia la experiencia escogiendo el modo "Invitado" para interactuar sin bases de datos (todo se guardará en tu navegador).

## Documentación de la API

Dado que utiliza **Supabase**, toda la base de datos se refleja de forma automática a través de API REST y WebSockets. 
La documentación técnica integral para tu conexión en tu propio proyecto la encuentras activa en el **Supabase Dashboard**:

*   **API Reference**: `https://app.supabase.com/project/_/api`

## Desarrollo local (Offline Mode)

Si prefieres trabajar en el código de forma completamente aislada sin enviar datos a la nube:
1. No modifiques ni crees el archivo `config.js`.
2. Haz clic en "Entrar como Invitado" en la aplicación.
3. El Gestor de Autenticación pondrá al sistema en "Modo Local" (Offline) usando el LocalStorage del navegador. Puedes exportar/importar tareas en \`.xlsx\` y \`.json\`.

## Desarrollo local (Supabase Cloud)

Para trabajar localmente pero inyectando los datos directamente a la base de datos en tiempo real:

1. Renombra o utiliza el archivo `.env` de prueba para tener a mano tus credenciales.
2. Copia tus credenciales dentro del archivo `config.js`:
   ```javascript
   window.CONFIG = {
       SUPABASE_URL: "TU_LINK", 
       SUPABASE_ANON_KEY: "TU_LLAVE"
   };
   ```
3. *(Atención)*: ¡Este archivo jamás se enviará al repositorio gracias al `.gitignore`!

## Estructura del proyecto

```text
.
├── index.html       # Interfaz principal, Landing Page, Modales
├── app.js           # Lógica central del tablero, Supabase Auth y Analytics
├── style.css        # Diseño premium: Glassmorphism, animaciones y Media Queries
├── config.js        # [Ignorado por Git] Tubería de inyección de Backend Local
├── netlify.toml     # Configuración para el motor de CI/CD 
└── .env             # Plantilla y anotador personal de variables
```

## Notas

- En el dashboard de Supabase (SQL Editor), es obligatorio que despliegues la tabla `boards` con seguridad a nivel de filas (RLS) impuesta.
- Asegúrate de agregar el puerto local de tu Live Server (ej. `http://localhost:5500/*`) en los Redirect URLs de Supabase.

## CI/CD (Netlify Automático)

Este proyecto cuenta con arquitectura *"Serverless Static Zero-Config"* diseñada íntegramente para despliegue ininterrumpido a Netlify.

- **Plataforma**: Netlify (Git Integration)
- **Activación**: Cada `push` al branch base.
- **Proceso (Inyección en Frío)**: 
  1. Netlify captura el código mediante webhook de git.
  2. El archivo de orquestación `netlify.toml` ejecuta el *Build Command*.
  3. El comando recolecta las variables de entorno inyectadas con seguridad global en la plataforma web de Netlify y automáticamente recompone desde cero el archivo de puente local (`config.js`).
  4. Los escaneos de falsos positivos en búsqueda de llaves públicas omitirán al archivo gracias al tag `SECRETS_SCAN_OMIT_PATHS = "config.js"`.
  5. Despliegue en el CDN distribuido.
