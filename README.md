# Amor en diciembre: GitHub Pages y Supabase

Aplicación estática Next.js para GitHub Pages, conectada directamente a Supabase Auth, Postgres y Storage. La seguridad depende de ejecutar correctamente `supabase/migrations/001_advent.sql` en el proyecto de Supabase y de mantener RLS activo. La clave publicable de Supabase se incluye en el navegador y no es secreta. No incluyas claves secretas, contraseñas ni sorpresas en el código o repositorio.

## Configuración de Supabase

En un proyecto nuevo y vacío, ejecuta `supabase/migrations/001_advent.sql` en SQL Editor. Este archivo crea tablas, políticas, funciones y un bucket privado. Crea dos usuarios confirmados en Authentication y asigna sus UUID en SQL Editor:

```sql
insert into public.members(user_id,role) values
('UUID-ADMIN','admin'),
('UUID-DESTINATARIA','partner');
```

Desactiva nuevos registros públicos en Authentication. Los usuarios no autorizados no tienen acceso por RLS. Usa contraseñas fuertes. No expongas la clave service_role.

## Desarrollo

Node 22 o superior. Instala con `npm ci`. Configura `NEXT_PUBLIC_SUPABASE_KEY` con la clave publicable del proyecto y ejecuta `npm run dev`. El proyecto está configurado para el subdirectorio `/amor-en-diciembre`.

## Publicación

GitHub Actions compila y publica en Pages. Define la variable de repositorio `SUPABASE_PUBLISHABLE_KEY` y configura Pages con GitHub Actions. El sitio estático y su código son públicos; solo los datos de Supabase, bajo las políticas de la migración, son privados. Los archivos abiertos se sirven mediante URLs temporales. El reloj de PostgreSQL controla las aperturas en America/Lima. La página nunca contiene los regalos futuros.

## Pruebas

`npm test`, `npm run test:db` (requiere Docker) y `npm run build`. Antes de compartir, prueba con las dos cuentas reales, verifica que RLS y el bucket son privados y comprueba los flujos de subida y lectura en Supabase.
