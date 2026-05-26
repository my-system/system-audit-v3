# Sentinel Audit Platform - System Audit V3

![Preview dashboard Sentinel Audit Platform](docs/preview.jpg)

## Ringkasan

System Audit V3 adalah dashboard audit digital untuk membantu tim memantau transaksi, mendeteksi anomali, mengelola alert, dan membaca risiko operasional dari satu pusat kontrol.

Project ini dibuat sebagai studi kasus internal tools: fokus pada alur monitoring, role-based access, data table, insight panel, dan tampilan dashboard yang cepat dipindai.

## Problem

Proses audit sering tersebar di banyak tempat: data transaksi, alert, investigasi, laporan, dan status sistem tidak berada dalam satu alur kerja yang sama. Akibatnya, tim butuh waktu lebih lama untuk melihat prioritas risiko dan menindaklanjuti kasus.

System Audit V3 menyatukan monitoring audit dalam satu dashboard sehingga status transaksi, alert, fraud rate, dan kesehatan sistem bisa dibaca lebih cepat.

## Role & Scope

- Merancang struktur dashboard, navigasi, dan hierarchy informasi.
- Membangun UI dashboard, transaksi, alert, investigasi, graph, laporan, dan settings.
- Menghubungkan data flow dengan database, seed data, authentication, dan role-based access.
- Menyusun tampilan visual dark dashboard agar cocok untuk workflow audit yang intensif.

## Features

- Real-time audit dashboard dengan KPI transaksi, alert, fraud rate, dan system health.
- Alert Center untuk memantau level risiko seperti critical, high, medium, dan low.
- Investigation flow untuk membantu tindak lanjut kasus audit.
- Transaction table dengan filter, status, dan data risk signal.
- Network graph dan AI insights sebagai area eksplorasi pola/anomali.
- Upload CSV/XLSX, report view, user management, dan role-based access.

## Tech Stack

- **Framework:** Next.js 15, React 19, TypeScript
- **Database & ORM:** PostgreSQL, Prisma
- **Authentication:** NextAuth v5, role-based access
- **State & Validation:** Zustand, Zod
- **UI:** Tailwind CSS, Radix UI, Lucide Icons
- **Data Display:** Recharts, table components, PapaParse, XLSX

## Live Demo

- **Demo:** https://system-audit-v3.vercel.app/login
- **Portfolio case study:** https://cinematic-portfolio-v3-seven.vercel.app/

## Demo Credentials

Gunakan akun demo berikut hanya untuk mencoba fitur portfolio/demo.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@sentinel.id` | `admin123` |
| Auditor | `rudi@sentinel.id` | `auditor123` |
| Analyst | `maya@sentinel.id` | `analyst123` |
| Viewer | `viewer@sentinel.id` | `viewer123` |

## Cara Menjalankan Local

```bash
git clone https://github.com/my-system/system-audit-v3.git
cd system-audit-v3
npm install
cp .env.example .env
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Setelah server berjalan, buka:

```text
http://localhost:3000
```

## Environment

Isi `.env` mengikuti `.env.example`. Minimal siapkan koneksi database PostgreSQL dan konfigurasi authentication sebelum menjalankan migration/seed.

## Project Status

Portfolio/demo project. Fokus utama project ini adalah menunjukkan kemampuan membangun dashboard audit, data-heavy UI, flow investigasi, dan sistem admin modern.
