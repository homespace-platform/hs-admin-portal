<div align="center">

# HomeSpace Admin Portal

**Back-office kiểm duyệt, KYC, hợp đồng, phân tích và vận hành.**

**Tiếng Việt** · [English](README.md)

![React 19](https://img.shields.io/badge/React%2019-2563eb?style=flat-square) ![Vite 8](https://img.shields.io/badge/Vite%208-2563eb?style=flat-square) ![TypeScript 6](https://img.shields.io/badge/TypeScript%206-2563eb?style=flat-square) ![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS%204-2563eb?style=flat-square) ![Last commit](https://img.shields.io/github/last-commit/homespace-platform/hs-admin-portal?style=flat-square&label=last%20commit) ![Commits](https://img.shields.io/github/commit-activity/t/homespace-platform/hs-admin-portal?style=flat-square&label=commits)

</div>

---

## Tổng quan

Ứng dụng quản trị một trang dành cho nhân sự HomeSpace, triển khai trên Vercel. Chỉ người dùng Keycloak có role quản trị mới truy cập được, mọi thao tác đi qua gateway.

## Tính năng chính

- **Dashboard và phân tích** — chỉ số nền tảng và mô hình giá.
- **Người dùng và KYC** — duyệt tài khoản và xác thực danh tính.
- **Tin đăng** — hàng chờ kiểm duyệt có cảnh báo.
- **Hợp đồng và blockchain** — giám sát hợp đồng và trạng thái proof on-chain.
- **Thông báo và vận hành** — phát thông báo, sức khỏe gửi, sức khỏe hệ thống, soạn tri thức AI.

## Vai trò trong hệ thống

| | |
|---|---|
| **Cổng / điểm truy cập** | `5173 (dev)` |
| **Phụ thuộc** | API Gateway, Keycloak, Firebase |
| **Được dùng bởi** | HomeSpace administrators |
| **Triển khai** | Vercel |

### Kiến trúc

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

## Công nghệ

| Hạng mục | Công nghệ |
|---|---|
| Language | TypeScript 6 |
| Framework | React 19, Vite 8 |
| Styling | Tailwind CSS 4, shadcn/ui |
| Auth | keycloak-js |

## Bắt đầu

**Yêu cầu:** Node.js ≥ 22 và gateway + Keycloak đang chạy.

**Chạy local**

```bash
cp .env.example .env.development
npm install
npm run dev
```

**Kiểm thử và build**

```bash
npm run lint
npm run build
npm run test:dashboard
npm run test:kyc
```

## Cấu hình

Biến `VITE_*` (xem `.env.example`): Keycloak, URL gateway, URL web, Firebase và chu kỳ cảnh báo hàng chờ. Các biến này công khai lúc build, không chứa bí mật.

## Cấu trúc thư mục

| Đường dẫn | Mô tả |
|---|---|
| `src/pages/` | Dashboard, người dùng, KYC, tin đăng, hợp đồng, blockchain, thông báo, vận hành, cài đặt |
| `src/features/` | Module theo tính năng |
| `src/services/` | Client gọi API gateway |
| `tests/` | Test Node |

## Tài liệu

- [Hướng dẫn triển khai toàn nền tảng](https://github.com/homespace-platform/hs-infra/blob/master/deploy/dokploy.md)

## Repo liên quan

[`hs-gateway-server`](https://github.com/homespace-platform/hs-gateway-server) · [`hs-core-api`](https://github.com/homespace-platform/hs-core-api) · [`hs-web-app`](https://github.com/homespace-platform/hs-web-app)

---

<div align="center">

Thuộc **[Nền tảng HomeSpace](https://github.com/homespace-platform)**

</div>
