# 🚀 Guía Definitiva de Despliegue: Kanban (Vanilla JS + Netlify + Supabase)

Este documento contiene los pasos exactos para subir tu aplicación a la nube de **Netlify** conectada a la base de datos **Supabase**, manteniendo tus llaves de seguridad ocultas usando variables de entorno dinámicas.

---

## 🛑 Paso 0: Preparar el Repositorio (GitHub)

Para que Netlify funcione correctamente, tu código fuente debe estar en un repositorio de GitHub y el archivo `config.js` **nunca** debe subirse.

1.  Abre tu terminal en la carpeta del proyecto.
2.  Asegúrate de que el archivo `.gitignore` contenga la línea `config.js`.
3.  Sube el código a GitHub:
    ```bash
    git add .
    git commit -m "Listo para deploy en Netlify"
    git push origin main
    ```

---

## 🌐 Paso 1: Importar el Proyecto a Netlify

1.  Entra en [Netlify.com](https://app.netlify.com/) e inicia sesión.
2.  Haz clic en el botón **"Add new site"** y selecciona **"Import an existing project"**.
3.  Conecta tu cuenta de **GitHub** y selecciona el repositorio de tu proyecto Kanban.

---

## ⚙️ Paso 2: Configurar las Variables Dinámicas (El Secreto)

Llegarás a la pantalla **"Site settings"** o **"Build configuration"**. Aquí es donde hacemos la magia para que tu aplicación Vanilla JS funcione sin exponer tus llaves de Supabase en el código fuente.

Completa los campos exactamente de la siguiente manera:

*   **Base directory:** *(déjalo completamente vacío)*
*   **Build command:** *(copia y pega esto textualmente)*
    ```bash
    echo "window.CONFIG={SUPABASE_URL:'$SUPABASE_URL',SUPABASE_ANON_KEY:'$SUPABASE_ANON_KEY'};" > config.js
    ```
*   **Publish directory:** `.` *(escribe solamente un punto)*

---

## 🔐 Paso 3: Añadir las Variables de Entorno y Desplegar

En la misma pantalla, desplázate más abajo hasta la sección **"Environment variables"** y haz clic en **Add environment variables**. Debes añadir dos campos exactos:

| Nombre de la Variable | Valor |
| :--- | :--- |
| `SUPABASE_URL` | La URL de tu proyecto Supabase *(Ej: https://xyz.supabase.co)* |
| `SUPABASE_ANON_KEY` | Tu llave pública y larga de formato "anon public" |

Una vez estén añadidas las dos llaves de arriba, busca y dale clic al gran botón verde que dice: **Deploy Site**.

> **¿Qué hace Netlify internamente?**  
> Descargará tu repositorio desde GitHub, ejecutará el comando `echo` para crear de la nada el archivo `config.js` y le inyectará tus llaves seguras de Supabase. Todo esto de forma invisible para los usuarios.

---

## 🔗 Paso 4: Autorizar tu Enlace (Supabase)

Una vez que Netlify termine, te dará tu enlace en vivo (por ejemplo: `https://mi-kanban-genial.netlify.app`). Debes decírselo a Supabase para que permita iniciar sesión desde allí.

1.  Ve al panel de tu proyecto en **Supabase** -> **Authentication** -> **URL Configuration**.
2.  En **Site URL**, pega la URL base que te dio Netlify.
3.  En **Redirect URLs**, añade tu URL seguida de un comodín para abarcar cualquier ruta de la app:
    ```text
    https://mi-kanban-genial.netlify.app/*
    ```

**🎉 ¡Listo!** Abre el link de tu Netlify. Tu aplicación ahora estará 100% operativa en la nube de forma segura, guardando datos y soportando logins de Google.
