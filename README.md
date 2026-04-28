# 🎓 Kanban Tutorial (Premium)

Aplicación web para gestionar una pizarra interactiva Kanban estructurada con un **Frontend en Vanilla JS (HTML/CSS/JS puros)** y un **Backend Asistido en Supabase (PostgreSQL + Auth)**. Incluye diseño "Glassmorphism" responsivo, métricas de retención, modo local (offline/invitado) integrado y configuración automatizada para despliegue en Netlify.

## 📋 Características Principales

- **Frontend**: Vanilla JavaScript + HTML5 + CSS3 Nativo (Sin React/Vue).
- **Backend**: SDK Nativo de Supabase.
- **Base de datos**: PostgreSQL (Vía Supabase REST API).
- **Almacenamiento Local**: LocalStorage (con límite preconfigurado estricto de seguridad de 5MB).

## 🗂️ Requisitos y Variables de Entorno

**Requisitos básicos:**
- **Cualquier Navegador web moderno** (Chrome, Firefox, Safari).
- *(Opcional)* Entorno Live Server para pruebas locales de CORS.

**Variables de entorno (Backend Supabase):**
Para conectar tu instancia pública con la base de datos en la nube, utiliza estas variables:

| Variable | Descripción |
| --- | --- |
| `SUPABASE_URL` | Enlace de conexión seguro al proyecto (Ej. `https://xxx.supabase.co`). |
| `SUPABASE_ANON_KEY` | Llave pública y anónima para inicialización e interacción desde el cliente web. |

## 🚀 Cómo ejecutar (Desarrollo Local)

### 1. Uso Offline (Modo Invitado)
El proyecto es estático, por ende no requiere inicialización de node ni compiladores.
1. Clona el repositorio a tu máquina.
2. Abre el archivo `index.html` en tu navegador, o utiliza un `Live Server`.
3. Inicia la experiencia escogiendo el modo "Invitado" para interactuar sin bases de datos (todo se guardará en tu navegador). 
4. No modifiques ni crees el archivo `config.js`. Puedes exportar/importar tareas en `.xlsx` y `.json`.

### 2. Uso con Supabase Cloud
Para trabajar localmente pero inyectando los datos directamente a la base de datos en tiempo real:
1. Renombra o utiliza el archivo `.env` de prueba para tener a mano tus credenciales.
2. Copia tus credenciales dentro del archivo `js/config.js`:
```javascript
window.CONFIG = {
    SUPABASE_URL: "TU_LINK", 
    SUPABASE_ANON_KEY: "TU_LLAVE"
};
```
> *(Atención)*: ¡Este archivo jamás se enviará al repositorio gracias a tu `.gitignore`!

## 🔍 Documentación y Notas

- **API Reference**: Toda la base de datos se refleja de forma automática a través de API REST y WebSockets. Encuéntrala en `https://app.supabase.com/project/_/api`
- **RLS**: En el dashboard de Supabase (SQL Editor), es obligatorio que despliegues la tabla `boards` con seguridad a nivel de filas (RLS) impuesta.
- **Redirects**: Asegúrate de agregar el puerto local de tu Live Server (ej. `http://localhost:5500/*`) en los Redirect URLs de Supabase.

## ⏱️ CI/CD (Netlify Automático)

Este proyecto cuenta con arquitectura *"Serverless Static Zero-Config"* diseñada para despliegue ininterrumpido.

| Etapa | Detalle |
| --- | --- |
| **Plataforma** | Netlify (Git Integration) |
| **Activación** | Cada `push` al branch base. |

**Proceso (Inyección en Frío):**
1. Netlify captura el código mediante webhook de git.
2. El archivo de orquestación `netlify.toml` ejecuta el *Build Command*.
3. El comando recolecta las variables de entorno inyectadas con seguridad global en Netlify y automáticamente recompone desde cero el archivo de puente local (`js/config.js`).
4. Los escaneos de falsos positivos omitirán al archivo gracias al tag `SECRETS_SCAN_OMIT_PATHS = "config.js"`.
5. Despliegue en el CDN distribuido.

## 📁 Estructura del proyecto

```text
CODIGO QUE EXPONER/
├── css/             # Hojas de estilo
│   └── style.css    # Diseño premium: Glassmorphism y animaciones
├── js/              # Lógica de la aplicación
│   ├── app.js       # Lógica central del tablero y Supabase
│   └── config.js    # [Ignorado por Git] Tubería de inyección de Backend Local
├── pages/           # Vistas secundarias (about, contact, privacy, terms)
├── index.html       # Interfaz principal, Landing Page, Modales
├── netlify.toml     # Configuración para el motor de CI/CD 
└── .env             # Plantilla y anotador personal de variables
```
