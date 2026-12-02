# Amor en diciembre

Calendario público de Adviento para GitHub Pages y Supabase. El sitio no requiere cuentas. El panel de edición se abre con un enlace secreto que recibe el propietario; no lo incluyas en código, archivos públicos ni mensajes a destinatarios del calendario. El enlace otorga control completo del contenido; quien lo tenga puede modificarlo. Si se pierde o se comparte por error, debe rotarse el hash en `advent_private.admin_secret` desde Supabase SQL Editor.

Cualquier visitante puede abrir el regalo del día y esta apertura es compartida por todos. Los días pasados sin abrir quedan cerrados. El estado se guarda en Supabase, no en el teléfono. Cada sorpresa se habilita a las 10:00 p. m. de su fecha y permanece disponible para abrirse por primera vez hasta la medianoche; la hora de PostgreSQL se interpreta en America/Lima. No se expone el contenido futuro, y los archivos del bucket `surprises` son privados; los archivos de regalos ya abiertos pueden ser leídos por cualquier visitante del calendario público.

## Configuración

El proyecto de Supabase ya fue configurado con las migraciones `001_advent.sql` y `002_public_calendar.sql`; no volver a ejecutarlas sobre una base ya configurada. La segunda requiere insertar el hash SHA-256 del enlace de administración en `advent_private.admin_secret`; nunca guardar el enlace secreto en el repositorio. Las claves `anon`/publishable de Supabase son públicas y la seguridad depende de las políticas RLS y de las funciones SQL.

El repositorio se publica mediante GitHub Actions. La variable de repositorio `SUPABASE_PUBLISHABLE_KEY` contiene la clave publicable de Supabase. Cambios en `main` generan una nueva versión de GitHub Pages.

## Uso

Abre el enlace privado del panel, selecciona un día, añade uno o varios bloques y pulsa **Guardar borrador** o **Publicar**. El borrador no cambia la publicación existente. Subidas de imágenes, videos y audios se almacenan en un bucket privado. Cada regalo debe publicarse antes de terminar su día; si falta contenido, no se marca abierto. El texto, las imágenes y los enlaces de regalos futuros no se envían al calendario público.

Las URLs de descarga de archivos abiertos tienen una validez de cinco minutos. Para renovar una URL, vuelve a abrir el recuerdo. El sitio público y su código son visibles para todos; no coloques sorpresas, contraseñas o el enlace de administrador en el repositorio.

## Desarrollo

Node 22 o superior. `npm ci`, establece `NEXT_PUBLIC_SUPABASE_KEY` y ejecuta `npm run dev`. El sitio usa el subdirectorio `/amor-en-diciembre`. `npm test` ejecuta pruebas de fechas y validación; `npm run test:db` comprueba el esquema de autenticación original en una base aislada con Docker; la variante pública requiere además pruebas de integración contra un proyecto de prueba.
