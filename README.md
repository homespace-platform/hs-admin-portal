<div align="center">

# HomeSpace Admin Portal

**Back-office for moderation, KYC, contracts, analytics and operations.**

**English** · [Tiếng Việt](README.vi.md)

![React 19](https://img.shields.io/badge/React%2019-2563eb?style=flat-square) ![Vite 8](https://img.shields.io/badge/Vite%208-2563eb?style=flat-square) ![TypeScript 6](https://img.shields.io/badge/TypeScript%206-2563eb?style=flat-square) ![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS%204-2563eb?style=flat-square) ![Last commit](https://img.shields.io/github/last-commit/homespace-platform/hs-admin-portal?style=flat-square&label=last%20commit) ![Commits](https://img.shields.io/github/commit-activity/t/homespace-platform/hs-admin-portal?style=flat-square&label=commits)

</div>

---

## Overview

A single-page admin application for HomeSpace staff, deployed on Vercel. Access is limited to Keycloak users with admin roles and all operations go through the gateway.

## Key features

- **Dashboard and analytics** — platform KPIs and price-model views.
- **Users and KYC** — account review and identity verification.
- **Properties** — listing moderation queue with queue alerts.
- **Contracts and blockchain** — contract oversight and on-chain proof status.
- **Notifications and operations** — broadcasts, delivery health, system health, AI knowledge editor.

## Role in the platform

| | |
|---|---|
| **Port / endpoint** | `5173 (dev)` |
| **Depends on** | API Gateway, Keycloak, Firebase |
| **Used by** | HomeSpace administrators |
| **Deployment** | Vercel |

### Architecture

```mermaid
flowchart LR
    web["Web<br/>Next.js"] & mobile["Mobile<br/>Expo"] & admin["Admin<br/>React + Vite"] --> gw["API Gateway<br/>:8080"]
    gw --> core["Core API<br/>:8081"] & ai["AI Service<br/>:8084"] & chat["Chat<br/>:8082"] & news["News<br/>:8083"] & notif["Notification<br/>:8085"]
    gw -. discovery .-> eureka["Discovery<br/>:8761"]
    kc["Keycloak"] -. JWT .-> gw
    core --> pg[("PostgreSQL")] & redis[("Redis")]
    core --> chain["Smart contracts<br/>Sepolia"]
    ai --> pgv[("pgvector")] & mongo[("MongoDB")]
    ai -. price model .- ml["Machine learning lab"]
    chat & news & notif --> mongo
    core & chat & news & kc --> kafka{{"Kafka"}} --> notif
    classDef cur fill:#2563eb,stroke:#1e3a8a,color:#fff,stroke-width:3px
    class admin cur
```

## Tech stack

| Layer | Technology |
|---|---|
| Language | TypeScript 6 |
| Framework | React 19, Vite 8 |
| Styling | Tailwind CSS 4, shadcn/ui |
| Auth | keycloak-js |

## Getting started

**Prerequisites:** Node.js ≥ 22 and a running gateway + Keycloak.

**Run locally**

```bash
cp .env.example .env.development
npm install
npm run dev
```

**Test and build**

```bash
npm run lint
npm run build
npm run test:dashboard
npm run test:kyc
```

## Configuration

`VITE_*` variables (see `.env.example`): Keycloak, gateway URL, web app URL, Firebase and admin queue alert polling. They are public at build time; no secrets.

## Project structure

| Path | Description |
|---|---|
| `src/pages/` | Dashboard, users, KYC, properties, contracts, blockchain, notifications, operations, settings |
| `src/features/` | Feature modules |
| `src/services/` | Gateway API clients |
| `tests/` | Node tests |

## Documentation

- [Platform deployment guide](https://github.com/homespace-platform/hs-infra/blob/master/deploy/dokploy.md)

## Related repositories

[`hs-gateway-server`](https://github.com/homespace-platform/hs-gateway-server) · [`hs-core-api`](https://github.com/homespace-platform/hs-core-api) · [`hs-web-app`](https://github.com/homespace-platform/hs-web-app)

---

<div align="center">

Part of **[HomeSpace Platform](https://github.com/homespace-platform)**

</div>
