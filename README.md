# Ustam Randevu

Berber / kuaför / güzellik salonu gibi küçük işletmelerin müşteri randevusu aldığı web uygulaması. npm workspaces ile yönetilen bir monorepo:

- **backend/** — Fastify + TypeScript + Prisma + PostgreSQL
- **frontend/** — Vue 3 (Composition API) + Vite + Pinia + Tailwind CSS

## Mimari

Çoklu işletme (multi-tenant) veri modeli: her `Business`in kendi `Staff`, `Service`, `WorkingHours`, `Customer` ve `Appointment` kayıtları vardır; her istek JWT içindeki `businessId` ile bu kayıtlara scoped edilir.

- `OWNER` rolü: işletme ayarları, personel/hizmet yönetimi dahil tüm işlemler.
- `STAFF` rolü: randevu ve müşteri işlemleri (personel/hizmet silme hariç).
- `/b/:slug`: girişe gerek olmayan, müşterilerin uygun saatleri görüp randevu talebi oluşturduğu genel sayfa.

## Gereksinimler

- Node.js ≥ 20
- Docker (yerel PostgreSQL için) — veya kendi PostgreSQL sunucunuz

## Kurulum

```bash
npm install                 # kök dizinde, tüm workspace bağımlılıklarını kurar

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

npm run db:up                # docker-compose ile PostgreSQL'i başlatır (5433 portu)
npm run prisma:migrate       # şemayı veritabanına uygular
npm run prisma:seed -w backend   # örnek işletme/personel/hizmet/randevu ekler (opsiyonel)

npm run dev                  # backend (3000) + frontend (5173) aynı anda çalışır
```

Not: `docker-compose.yml` PostgreSQL'i **5433** portunda yayınlar (5432 başka bir servis tarafından kullanılıyor olabilir diye). Kendi PostgreSQL sunucunuzu kullanacaksanız `backend/.env` içindeki `DATABASE_URL`'i buna göre güncelleyin.

Seed sonrası giriş bilgileri: `ahmet@ustamrandevu.test` / `password123`, genel randevu sayfası: `http://localhost:5173/b/berber-ahmet`.

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Backend + frontend'i birlikte başlatır |
| `npm run dev:backend` / `npm run dev:frontend` | Sadece birini başlatır |
| `npm run build` | Her iki projeyi de derler |
| `npm run prisma:studio` | Prisma Studio'yu açar |
| `npm run db:up` / `npm run db:down` | Docker Postgres'i başlatır/durdurur |

## API Özeti

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET/PATCH /api/business`, `GET/PUT /api/business/working-hours`
- `GET/POST/PATCH/DELETE /api/staff`, `/api/services`, `/api/customers`, `/api/appointments`
- `GET /api/public/business/:slug`, `GET /api/public/business/:slug/availability`, `POST /api/public/business/:slug/appointments`

Tüm `/api/*` uçları (public hariç) `Authorization: Bearer <token>` header'ı gerektirir.
