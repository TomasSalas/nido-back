# Nido — Backend API

API REST para la gestión compartida de gastos mensuales en pareja (CLP), con soporte de cuotas avanzadas (`3/48 → 4/48`) y copiado inteligente desde el mes anterior.

## Stack
- Node.js 24+ (carga nativa de `.env` con `--env-file-if-exists=.env` / `process.loadEnvFile`, **sin `dotenv`**)
- TypeScript + Express 5
- Drizzle ORM + PostgreSQL 16 (Docker)
- Zod + JWT + `crypto.scrypt`
- OpenSpec en [`openspec/`](./openspec/)

## Inicio rápido
```bash
docker compose up -d
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

Cuenta demo tras `pnpm db:seed`:
- Correo: `tomas@nido.cl` (o `javiera@nido.cl`)
- Contraseña: `nido1234`
- Código de invitación del hogar: `NIDO26`
