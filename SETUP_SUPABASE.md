# 🗄️ Guía Definitiva de Configuración: Supabase (Kanban Data)

Este documento te guiará paso a paso para inicializar tu base de datos en Supabase, conectarla con tu aplicación y asegurar correctamente tu proyecto Kanban.

---

## 🔑 Paso 1: Obtener tus Llaves de API (URL y ANON_KEY)

Inicia sesión en [Supabase.com](https://supabase.com/) y crea un nuevo proyecto. Una vez dentro de tu panel (Dashboard):

1. Ve a la parte inferior del menú izquierdo y haz clic en la tuerca de **Settings** (Configuración).
2. Haz clic en la opción **API** en el menú secundario.
3. Aquí encontrarás en la sección *Project URL* tu `SUPABASE_URL` (Debe verse así: `https://[referencia].supabase.co`).
4. Justo debajo, en la sección *Project API keys*, ubica la que tiene el tag verde **`anon`** **`public`**. Esa es tu `SUPABASE_ANON_KEY`.

> Copia estos dos valores. Son los que debes pegar en `config.js` (para pruebas locales) y en las variables de entorno de Netlify (para producción).

---

## 💾 Paso 2: Crear tu Base de Datos y Tabla Kanban

Nuestra aplicación necesita una tabla llamada **`boards`** (Tableros) para almacenar las columnas y tareas de cada usuario en línea.

1. En el menú de la izquierda de Supabase, entra al **SQL Editor** (Ícono de símbolo matemático de mayor/menor `</>`).
2. Haz clic en el botón azul **"New Query"** (Nueva consulta).
3. **Copia y Pega absolutamente todo el bloque SQL de abajo en el editor:**

```sql
-- 1. Crear la tabla principal de tableros (boards)
CREATE TABLE public.boards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) NOT NULL UNIQUE,
    title TEXT DEFAULT 'Mi Tablero',
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Habilitar RLS (Row Level Security - El gran escudo de seguridad)
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;

-- 3. Crear Políticas de Acceso (Para que nadie hackee los tableros de otros)
-- A) Leer: Solo puedes seleccionar y leer tu propio tablero
CREATE POLICY "Permitir leer tablero propio" ON public.boards 
FOR SELECT USING (auth.uid() = user_id);

-- B) Insertar: Solo puedes crear un tablero a tu nombre
CREATE POLICY "Permitir crear tablero propio" ON public.boards 
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- C) Actualizar: Solo tú puedes modificar tus tareas
CREATE POLICY "Permitir editar tablero propio" ON public.boards 
FOR UPDATE USING (auth.uid() = user_id);
```

4. Haz clic derecho en el código y presiona **"Run"** (o presiona `Ctrl + Enter` o `Cmd + Enter`). Si todo sale bien, dirá *Success. No rows returned*. ¡Tu base de datos está lista!

---

## 🔒 Paso 3: Activar Login de Google

Para que el botón de **Entrar con Google** funcione en tu Kanban, debes habilitarlo:

1. Ve a **Authentication** (Menú izquierdo, ícono de dos personas).
2. Entra a **Providers** (Proveedores).
3. Abre la pestaña de **Google** y activa el interruptor (Enable Google).
4. **IMPORTANTE:** Aquí te pedirá un `Client ID` y `Client Secret`. Estos los tienes que generar tú mismo en la [Consola de Google Cloud](https://console.cloud.google.com/) creando Credenciales de OAuth 2.0. *(Si no sabes cómo hacerlo, busca un tutorial de 3 minutos en youtube: "Supabase Google OAuth setup")*.

---

## 🌐 Paso 4: Autorizar tu Dominio

Supabase bloquerá por seguridad todo intento de inicio de sesión que no venga explicitamente de un enlace tuyo autorizado. Debes "confíar" en tu app local y en tu app en la nube:

1. Ve a **Authentication** -> **URL Configuration**.
2. **Site URL:** Pega la ruta donde vivirá finalmente tu Kanban (Tu enlace de Netlify, o de Vercel).
3. **Redirect URLs** (Urls de redirección permitidas): Aquí debes pulsar agregar y poner:
   * `http://localhost:5500/*` *(o el puerto donde corre tu Live Server para probar en tu compu)*
   * `http://127.0.0.1:5500/*`
   * `https://tu-nombre-en-netlify.netlify.app/*` *(Reemplazalo por el de verdad)*

---
¡Misión cumplida! Todo tu Backend autogestionado (Base de Datos + Servidor de Usuarios + Proveedor Social + API Auto Generada) está **100% operativo**.
