# MyID Admin

Aplicación web progresiva (PWA) en español para administración de empleados. La interfaz usa Supabase para autenticación y PostgreSQL con Row Level Security.

## Incluido en esta primera entrega

- Inicio de sesión por correo y contraseña.
- Acceso por enlace/código enviado por correo (OTP de Supabase).
- Recuperación de contraseña.
- Panel con métricas calculadas desde los registros reales.
- Alta, búsqueda, edición, restricción, reactivación y eliminación de empleados.
- Registro de acciones administrativas.
- Interfaz adaptable a móvil y escritorio; manifiesto PWA y caché del shell.

No hay empleados, métricas ni credenciales de ejemplo. La app no permite el acceso hasta configurar Supabase y dar de alta al primer administrador.

## Configuración del backend

1. Crear un proyecto en https://supabase.com/.
2. Abrir SQL Editor y ejecutar `supabase/schema.sql`.
3. En Authentication, crear el usuario administrador inicial y confirmar su correo.
4. Copiar el UUID del usuario y ejecutar el INSERT comentado al final del SQL, sustituyendo UUID y nombre.
5. En Authentication > URL Configuration, configurar la URL publicada como Site URL y añadirla a Redirect URLs.
6. En Authentication > Providers > Email, habilitar Email OTP y configurar SMTP propio para producción.
7. Copiar Project URL y anon/public key desde Project Settings > API y pegarlos en `app.js` dentro de `CONFIG`.

La anon key está diseñada para usarse en el cliente y queda limitada por RLS. **Nunca** colocar la service_role key en el navegador ni en GitHub.

## Publicación

Publicar el contenido de `MyID-Admin` como sitio estático en Cloudflare Pages, Netlify o GitHub Pages. Se requiere HTTPS para autenticación y PWA. Aún no hay URL pública: el despliegue no se ha realizado.

## Pendiente / limitaciones conocidas

- El acceso por nombre de usuario y contraseña aún no está implementado; por seguridad, esta versión usa correo y contraseña y no expone un directorio público de correos.
- Crear un empleado crea un registro administrativo, no una cuenta de acceso del empleado.
- Restablecimiento de contraseña disponible para cuentas de Auth; las fichas de empleados no tienen credenciales independientes.
- Notificaciones, funciones IA y seguimiento detallado de actividad quedan para la siguiente fase.
- El alta inicial del administrador es manual y controlada; no existe registro público de administradores.

## Seguridad

Las operaciones sobre empleados y auditoría se protegen con políticas RLS y autorización en PostgreSQL. La interfaz no sustituye los controles del servidor. Revisar políticas, SMTP, copias de seguridad y configuración de Auth antes de producción.
