# MyID Admin

Aplicación web y móvil para administración de empleados.

## Alcance

- Interfaz en español, adaptable a escritorio y móvil.
- Acceso de administrador mediante usuario y contraseña.
- Acceso por correo con código de verificación.
- Gestión de empleados: alta, búsqueda, edición, baja, restricción y reactivación.
- Restablecimiento y cambio de credenciales.
- Notificaciones, seguimiento de actividad y panel administrativo.
- Auditoría de acciones y permisos por rol.

## Principios obligatorios

- No incluir usuarios, empleados, métricas ni actividad ficticios.
- No simular acciones: cada control debe conectarse a una operación real.
- No guardar contraseñas en texto plano; usar un proveedor de autenticación seguro.
- Aplicar autorización en el servidor y políticas de acceso a los datos.
- No subir secretos, claves API, tokens ni credenciales al repositorio.
- Mantener persistencia real y validar entradas tanto en cliente como en servidor.

## Estado inicial

Carpeta de proyecto creada. La implementación, integración del backend, pruebas y despliegue están pendientes.

## Diseño

Archivo Figma: https://www.figma.com/design/Wi0B6tV8ViXYSeMIcG4PTt

## Arquitectura prevista

La arquitectura definitiva del backend y el proveedor de autenticación/base de datos se documentarán antes de integrar credenciales o datos reales.
