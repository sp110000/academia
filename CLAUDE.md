# CLAUDE.md — Academia Historias Clínicas

## Comandos
- `npm run dev` · `npm run build` · `npm start`
- `npm run typecheck` · `npm run lint`
- `npm run db:generar` (tras cambiar `src/db/schema.ts`) · `npm run db:migrar`
- `npm run test:e2e` (requiere servidor en :3000; en el contenedor de Claude usar `PW_CHROMIUM=/opt/pw-browsers/chromium`)
- `npm run crear-admin -- correo "Nombre"` · `npm run crear-estudiante -- correo "Nombre"` (solo pruebas)

## Convenciones
- Código, rutas, tablas y textos en español. Moneda COP (enteros, sin decimales). Zona America/Bogota.
- Validación con zod y permisos SIEMPRE en el servidor (`exigirSesion`, `exigirAdmin` en `src/lib/sesion.ts`).
- Migraciones versionadas en `drizzle/`; nunca editar una migración ya publicada.
- Cuentas: no hay registro abierto. `obtenerOCrearCuenta` crea el usuario sin contraseña y envía enlace; nunca se envían contraseñas.
- Acciones sensibles se registran con `registrarAuditoria`.
- `referencias/` (fotos con datos personales) está en .gitignore: no subir, no copiar sus datos a código ni pruebas.
- No subir firma, videos ni claves. Variables en `.env.example`.

## Decisiones
- Costo fijo $0: Netlify Free (permite uso comercial; Vercel Hobby no), Neon Free (región São Paulo), Gmail SMTP con contraseña de aplicación, GitHub Actions.
- Desarrollo a medida en lugar de Moodle: Moodle requiere servidor PHP permanente (no gratuito) y plugins para catálogo, compra y consulta pública.
- Auth: Better Auth (email+contraseña, restablecimiento, límite de intentos en BD, 2FA TOTP obligatoria para admin).
- Videos: YouTube no listado o público (playlist por curso). Privado NO funciona incrustado. El servidor solo entrega el ID a quien compró. Sin enlaces que expiren (limitación aceptada).
- Vendedor: persona natural (confirmar con contador IVA y factura electrónica).
- Los cursos los entrega el director; se cargan desde el panel de administración (fase 2).
- Constancia oficial aprobada: dorada-v1 de historiasclinicas.net ACADEMY. Conservar las versiones históricas.

## Fases
1 Base, cuentas y despliegue de prueba ✔ · 2 Catálogo y admin ✔ · 3 Compra (prueba) ✔ · 4 Campus y clases ✔ · 5 Examen, constancias y consulta pública ✔ · 6 Seguridad, producción y botón «Academia».

## Notas de implementación
- Panel admin: server actions en `src/app/admin/acciones.ts`; cada una llama `exigirAdmin()`. No usar layout con `exigirAdmin` en /admin (rompe /admin/dos-pasos).
- La ficha pública (`fichaCurso`) nunca devuelve `youtubeId` ni contenido de clases.
- Publicar exige precio, intensidad + justificación, docente, ≥1 clase y preguntas activas ≥ preguntas por intento.
- Neon (producción, rama br-hidden-paper-b6daul4t): las migraciones se aplican en el build de Netlify (`db:migrar:prod`).
- Pagos: Wompi (checkout alojado). `src/lib/wompi.ts` firma de integridad y verificación de avisos; `src/lib/pagos.ts` `procesarTransaccion` idempotente (huella transacción:estado única + `FOR UPDATE` de la orden; verifica monto y moneda). Webhook: `/api/pagos/wompi`. Al volver del checkout se consulta la transacción a Wompi.
- Sin WOMPI_ENV se usa la pasarela simulada (`/compra/simulador`); queda bloqueada si BETTER_AUTH_URL es el dominio definitivo.
- `CORREO_BUZON_LOCAL=1` (solo desarrollo/pruebas) guarda correos en `.correos/` en vez de exigir SMTP.
- Los correos se envían después de confirmar la transacción de base de datos.
- Avance: `progreso_clase`. Video: mapa de tramos de 5 s realmente reproducidos (saltos no cuentan), completa al 90 %; la duración del reproductor no se acepta si es < 50 % de la registrada. Texto/PDF: botón «Marcar como completada». Acceso verificado con `tieneAcceso` en página y API.
- Reproductor: YouTube IFrame API (youtube-nocookie) sobre un nodo que React no administra (si no, falla al navegar).

## Notas fase 5
- Constancias: datos en `src/constancias/datos.ts`, plantillas registradas en `src/constancias/index.ts`. La compra activa la matrícula. La aprobación emite automáticamente el PDF con QR. Vigencia de dos años desde la realización en Bogotá, sin prórroga por corrección.
- «Actualizar fecha» = nueva realización (ciclo+1) del examen, sin pagar; la constancia anterior sigue verificable.
- Consulta pública: POST por server action, límites 10/h por IP y 5/h por documento, solo hashes en `consulta_publica`.
- Solicitudes admin: botones con `formAction` separados (aprobar/rechazar).

## Token de historiasclinicas.net
- `/token?equipo=…` vende el token que activa la app; `src/lib/token.ts`. Referencias `HCT-…`: `procesarTransaccion` las deriva a `procesarToken`. El token es una firma Ed25519 y no se guarda. Ver `docs/token.md`.
