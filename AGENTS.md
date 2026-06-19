# Guía para Agentes - Tutorial Kanban

## Stack Tecnológico Core
- **Frontend**: Vanilla JS, HTML5, CSS3 (Glassmorphism).
- **Backend**: Supabase (Auth, PostgreSQL, Realtime).
- **Despliegue**: Netlify (Estático).

## Flujos Críticos y Detalles Importantes
- **Inyección de Configuración**: `js/config.js` está en el **.gitignore**. En producción, Netlify lo genera usando el comando de build en `netlify.toml`. No commitear cambios en este archivo.
- **Entorno**: El modo Cloud requiere `SUPABASE_URL` y `SUPABASE_ANON_KEY`.
- **Desarrollo**: Proyecto estático. Ejecutar vía `index.html` o Live Server.
- **Verificación**: No existe una suite de tests automáticos. `npm test` es un placeholder. Verificar cambios manualmente en el navegador.

## Notas de Arquitectura
- **Punto de Entrada**: `index.html` contiene tanto la landing page como el contenedor de la app.
- **Lógica Principal**: Centralizada en `js/app.js`.
- **Identidad**: `KanbanIdentity` gestiona tanto usuarios Invitados como de Google.
