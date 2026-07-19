# VinUrban Centenario — Control de Pagos de Vigilancia (MVP)

Sistema web responsive para controlar qué familias de una urbanización están al día en el pago de vigilancia mediante códigos QR.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui
- Supabase (Auth + PostgreSQL + RLS)
- React Hook Form + Zod
- html5-qrcode + qrcode
- pnpm

## Requisitos

- Node.js 20+
- pnpm 9+
- Proyecto en [Supabase](https://supabase.com)

## Instalación

### 1. Clonar e instalar

```bash
pnpm install
cp .env.example .env.local
```

### 2. Configurar variables de entorno

En `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

Obtén estos valores en **Supabase → Project Settings → API**.

`SUPABASE_SERVICE_ROLE_KEY` es **solo servidor** (creación de usuarios). Nunca la expongas al cliente ni uses prefijo `NEXT_PUBLIC_`.

### 3. Base de datos

En el **SQL Editor** de Supabase, ejecuta **en orden y por separado**:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/003_add_superadmin_role.sql` *(solo este statement; confirma antes de seguir)*
3. `supabase/migrations/004_user_management.sql`
4. `supabase/migrations/005_username_login.sql`
5. (Opcional) revisa `supabase/migrations/002_seed_helper.sql`

### 4. Crear el SuperAdmin (única vez en Supabase)

1. **Authentication → Users → Add user** — crea un solo usuario.
2. El trigger crea el registro en `public.users`.
3. Asigna el rol:

```sql
update public.users
set role = 'superadmin',
    name = 'SuperAdmin',
    username = 'superadmin',
    email = (select email from auth.users where id = '<UUID>'),
    is_active = true
where id = '<UUID>';
```

Login del SuperAdmin: su **correo** de Auth (o username si está configurado).  
Admin/vigilante: solo **usuario** (sin correo).

A partir de aquí, **admin** y **vigilante** se crean desde la app (**Usuarios**). No uses el panel de Auth de nuevo.

### 5. Ejecutar

```bash
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Roles

| Rol | Rutas | Permisos |
|-----|-------|----------|
| `superadmin` | `/admin`, `/admin/users` | Todo lo de admin + gestión de usuarios |
| `admin` | `/admin` | CRUD familias, pagos, QR. Sin usuarios |
| `vigilante` | `/guard` | Escanear QR y consultar estado |

Usuarios desactivados (`is_active = false`) no pueden iniciar sesión. No se eliminan.

## Flujo del vigilante

1. Inicia sesión → pantalla **Escanear QR**
2. Escanea el QR de la vivienda (contiene solo el UUID)
3. Ve estado **AL DÍA** / **PENDIENTE** en menos de 2s
4. **Escanear nuevamente** para el siguiente

## Estado de pago

No se almacena. Se calcula:

```
paid_until_date >= hoy  →  AL DÍA
paid_until_date <  hoy  →  PENDIENTE
```

El admin elige mes/año; el sistema guarda el **último día de ese mes** en `paid_until_date`.

## Dirección

No se persiste. Se genera:

```
Calle {street} Mz {block} Lote {lot} Etapa {stage}
```

Única por combinación `street + block + lot + stage`.

## Estructura

```
app/                 # Rutas (login, admin, guard, users)
components/          # UI compartida + shadcn
features/            # Módulos (auth, families, scanner, users)
lib/                 # Utils, validaciones, QR, estado
services/            # Server Actions
supabase/            # Clientes (incl. admin/service role) + migraciones
types/               # Tipos TypeScript
middleware.ts        # Protección de rutas por rol
```

## Scripts

```bash
pnpm dev      # desarrollo
pnpm build    # producción
pnpm start    # servir build
pnpm lint     # ESLint
```

## Seguridad

- Middleware exige sesión (excepto `/login`) y respeta `is_active`
- `/admin/users` solo `superadmin`
- Roles en `public.users` + RLS
- Usuarios nuevos vía `auth.admin.createUser` (service role en servidor)
- El QR solo contiene el UUID de la familia

## Multi-tenant (futuro)

El MVP es de una sola urbanización. La arquitectura evita acoplamientos que impidan agregar `urbanization_id` más adelante.
