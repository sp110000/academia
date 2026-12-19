# Academia Historias Clínicas

Plataforma de cursos virtuales (educación informal) de academia.historiasclinicas.net.

Stack: Next.js 15 (TypeScript) · PostgreSQL (Neon) con Drizzle · Better Auth · Netlify · Gmail SMTP.

## Desarrollo local

Requisitos: Node 22 y PostgreSQL 16.

```bash
npm install
cp .env.example .env.local        # y completa BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run db:migrar
npm run crear-admin -- tu-correo@ejemplo.com "Tu Nombre"
npm run dev
```

Sin `SMTP_USER`/`SMTP_PASS` los correos no se envían: quedan en `.correos/buzon.jsonl`
(ahí está el enlace para definir la contraseña).

## Pruebas

```bash
npm run typecheck && npm run lint
npm run build && npm start         # en otra terminal:
npm run test:e2e                   # celular y escritorio
```

## Despliegue (Netlify + Neon, planes gratuitos)

Pasos detallados en `docs/despliegue.md`. Para cargar cursos: `docs/publicar-curso.md`.
