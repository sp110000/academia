# Despliegue de prueba (gratuito)

Tú creas las cuentas y escribes las claves en Netlify. Nunca las pegues en el chat ni en el repositorio.

## 1. Base de datos — Neon
1. Entra a https://neon.tech y regístrate con GitHub o Google (plan Free, sin tarjeta).
2. Crea un proyecto: nombre `academia`, región **AWS South America (São Paulo)** (la más cercana a Colombia), Postgres 16.
3. En *Connect* copia la cadena de conexión (la que termina en `?sslmode=require`).

## 2. Contraseña de aplicación de Gmail
1. Activa la verificación en dos pasos en tu cuenta de Google (myaccount.google.com → Seguridad).
2. Ve a https://myaccount.google.com/apppasswords, crea una llamada «Academia» y copia los 16 caracteres.

## 3. Sitio — Netlify
1. Entra a https://app.netlify.com con tu cuenta de GitHub (plan Free).
2. *Add new site → Import an existing project → GitHub →* `sp110000/academia`.
3. Antes de desplegar, en *Site configuration → Environment variables* crea:
   - `DATABASE_URL` = cadena de Neon
   - `BETTER_AUTH_SECRET` = 32 bytes aleatorios (genéralos con `openssl rand -base64 32`, o pídeme el comando para tu sistema)
   - `BETTER_AUTH_URL` = `https://<tu-sitio>.netlify.app` (luego `https://academia.historiasclinicas.net`)
   - `SMTP_USER` = tu correo de Gmail · `SMTP_PASS` = contraseña de aplicación
   - `CORREO_NOMBRE` = Academia Historias Clínicas
4. En *Site configuration → Build & deploy → Functions → Region* elige **São Paulo (sa-east-1)** si tu plan lo permite, para que el servidor quede junto a la base de datos.
5. *Deploy*. La compilación aplica las migraciones automáticamente.
6. Crea tu administrador (una vez) desde tu computador:
   `DATABASE_URL=... BETTER_AUTH_URL=... BETTER_AUTH_SECRET=... SMTP_USER=... SMTP_PASS=... npx tsx scripts/crear-admin.mts correo "Nombre"`
   (o pídemelo y te doy el comando exacto). Te llega el enlace para definir la contraseña y luego activas los dos pasos.

## 4. Dominio (solo cuando lo aprobemos)
En Netlify: *Domain management → Add domain →* `academia.historiasclinicas.net`.
En Namecheap → *Advanced DNS → Add new record*:

| Tipo | Host | Valor | TTL |
|---|---|---|---|
| CNAME | `academia` | `<tu-sitio>.netlify.app.` | Automatic |

No se modifica ningún registro existente. Netlify emite el certificado HTTPS solo.

## Respaldos automáticos (gratis)
1. En GitHub → repositorio academia → Settings → Secrets and variables → Actions → New repository secret:
   - `DATABASE_URL_RESPALDO`: la misma cadena de conexión de Neon que pusiste en Netlify.
   - `CLAVE_RESPALDO`: una frase larga que solo tú conozcas (guárdala en tu gestor de contraseñas; sin ella el respaldo no se puede abrir).
2. Actions → «Respaldo diario de la base de datos» → Run workflow, para probarlo.
3. Restaurar (en un computador con PostgreSQL 18):
   `openssl enc -d -aes-256-cbc -pbkdf2 -in respaldo.dump.enc -out respaldo.dump` y luego
   `pg_restore --no-owner --clean --if-exists -d "<cadena de una base vacía o rama de Neon>" respaldo.dump`.
