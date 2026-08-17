# AI Subscription & Payment Platform — Architecture

## Goal

Build a platform where users can manage subscriptions, track recurring expenses, receive payment reminders, generate invoices, analyze spending with AI, and eventually support automated payments and blockchain payments.

## 1. Overall Architecture
```
                         ┌─────────────────────┐
                         │      Next.js        │
                         │   Web Application   │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │     API Gateway     │
                         │   NestJS / Node.js  │
                         └──────────┬──────────┘
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        │                           │                           │
        ▼                           ▼                           ▼
 Subscription Service        Payment Service              AI Service
        │                           │                           │
        │                           │                           ▼
        │                           │                     Python/FastAPI
        │                           │                           │
        └──────────────┬────────────┴──────────────┬───────────┘
                        ▼                           ▼
                  PostgreSQL                     Redis
                        │                           │
                        │                    ┌──────┴──────┐
                        │                    │             │
                        │                 BullMQ        Workers
                        │                    │
                        ▼                    ▼
                  Application         Billing / Email /
                     Data              Notifications
```

---

## Phase 1 — Project Foundation

**Duration:** 3–4 days

Set up the entire development environment first.

### Frontend

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- React Query
- Zustand
- Recharts

### Backend

- NestJS
- TypeScript
- Prisma
- PostgreSQL
- Redis

### Infrastructure

- Docker
- GitHub
- GitHub Actions
- `.env` configuration

### Initial Repository Structure

```
subflow/
│
├── apps/
│   ├── web/
│   └── api/
│
├── services/
│   ├── ai-service/
│   └── fraud-service/
│
├── packages/
│   ├── database/
│   ├── types/
│   └── config/
│
├── contracts/
│   └── stellar/
│
├── docker/
│
├── docs/
│
└── .github/
    └── workflows/
```

Use a monorepo so the project remains manageable as it grows.

---

## Phase 2 — Authentication & User Management

**Duration:** 3–5 days

### Authentication

- Email/password
- Google OAuth
- JWT/session management
- Refresh tokens
- Password reset
- Email verification

### Roles

- `USER`
- `MERCHANT`
- `ADMIN`

### User Profile

```
User
 ├── name
 ├── email
 ├── phone
 ├── avatar
 ├── timezone
 ├── currency
 └── preferences
```

### Also Implement

- RBAC
- Login history
- Device/session management
- Audit logs

---

## Phase 3 — Subscription Management

**Duration:** 1 week

This is your MVP core.

### Users Should Be Able To

- Create subscription
- Edit subscription
- Pause subscription
- Resume subscription
- Cancel subscription
- Delete subscription

**Example:**

| Field | Value |
|---|---|
| Name | Netflix |
| Plan | Premium |
| Price | ₹649 |
| Billing | Monthly |
| Next payment | 20 Aug |
| Category | Entertainment |
| Status | Active |

### Subscription Categories

- Entertainment
- Productivity
- Cloud
- Education
- Fitness
- Software
- News
- Gaming
- Other

### Dashboard

Display:

- Monthly spending
- Yearly spending
- Active subscriptions
- Upcoming payments
- Cancelled subscriptions
- Most expensive subscription

---

## Phase 4 — Payment System

**Duration:** 1–2 weeks

Now introduce real payment infrastructure. Start with Stripe, rather than blockchain.

### Implement

- Customer
- Payment Method
- Subscription
- Invoice
- Payment
- Refund
- Failed Payment

### Payment Lifecycle

```
Subscription Created
        ↓
Payment Scheduled
        ↓
Payment Attempt
        ↓
 ┌──────┴──────┐
 ▼             ▼
Success       Failed
 │             │
 ▼             ▼
Invoice       Retry
 │             │
 ▼             ▼
Notification  Alert
```

### Webhooks

This is very important.

Create:

```
POST /webhooks/stripe
```

Handle events such as:

- `payment_succeeded`
- `payment_failed`
- `invoice_created`
- `invoice_paid`
- `subscription_updated`
- `subscription_cancelled`

Don't rely only on frontend payment responses. Your backend should treat payment-provider webhooks as the source of truth.

---

## Phase 5 — Invoice System

**Duration:** 4–5 days

Build a proper invoice engine.

### Invoice

```
Invoice
 ├── Invoice Number
 ├── Customer
 ├── Merchant
 ├── Subscription
 ├── Amount
 ├── Tax
 ├── Discount
 ├── Total
 ├── Due Date
 ├── Status
 └── PDF
```

### Statuses

- `DRAFT`
- `OPEN`
- `PAID`
- `FAILED`
- `VOID`
- `REFUNDED`

### Merchant Branding

Allow:

- Company logo
- Company name
- Address
- Tax ID
- Brand colors
- Invoice template
- Footer

Generate downloadable PDFs.

---

## Phase 6 — Redis + Background Jobs

**Duration:** 4–6 days

This is where your backend becomes more production-like.

Use: **Redis + BullMQ**

### Queues

- `billing_queue`
- `notification_queue`
- `email_queue`
- `invoice_queue`
- `analytics_queue`
- `fraud_queue`

**Example flow:**

```
Subscription
      ↓
Due Date
      ↓
BullMQ
      ↓
Billing Worker
      ↓
Payment Provider
      ↓
Webhook
      ↓
Database
```

Don't execute long-running tasks directly inside HTTP requests.

---

## Phase 7 — Notification System

**Duration:** 3–4 days

### Email

Trigger on:

- Subscription created
- Payment successful
- Payment failed
- Payment upcoming
- Subscription cancelled
- Invoice generated

### Push Notifications

Eventually:

> Your Netflix payment of ₹649 is due tomorrow.

### Notification Preferences

Let users choose:

| Notification | Default |
|---|---|
| Email | ON |
| Push | ON |
| Marketing | OFF |
| Payment | ON |
| AI Insights | ON |

---

## Phase 8 — Analytics Dashboard

**Duration:** 1 week

Create visual analytics.

### Charts

- Monthly spending
- Yearly spending
- Category spending
- Subscription growth
- Payment success rate
- Failed payments
- Average subscription value

**Example:**

```
Monthly Spending

₹
│                 █
│           █     █
│     █     █     █
│ █   █     █     █
└────────────────────
 Jan Feb Mar Apr May
```

### Advanced Metrics

For merchants:

- MRR
- ARR
- Churn
- LTV
- ARPU
- Failed Payment Rate
- Renewal Rate

This makes the project much more valuable than a basic subscription tracker.

---

## Phase 9 — AI Spending Advisor 🤖

**Duration:** 1–2 weeks

Now add AI. Create a separate **Python + FastAPI** AI service.

### Architecture

```
User Data
    ↓
Transaction Processor
    ↓
Feature Extraction
    ↓
AI Service
    ↓
LLM
    ↓
Financial Insights
```

### AI Can Answer

- "How much am I spending on subscriptions?"
- "Which subscriptions should I cancel?"
- "Why did my spending increase?"
- "What can I save next month?"

### AI Features

**Subscription Analyzer** — detect:

- Unused subscriptions
- Duplicate services
- Price increases
- Expensive subscriptions
- Spending spikes

**Savings recommendations — example:**

> You currently spend ₹4,820/month on subscriptions.
>
> Based on your usage, cancelling 2 low-usage subscriptions could save approximately ₹1,200/month.

---

## Phase 10 — Fraud Detection 🛡️

**Duration:** 1–2 weeks

Create a dedicated ML service.

```
Transaction
      ↓
Feature Engineering
      ↓
ML Model
      ↓
Risk Score
      ↓
Decision
```

### Risk Score

| Range | Level |
|---|---|
| 0–30 | LOW |
| 31–70 | MEDIUM |
| 71–100 | HIGH |

### Indicators

- Unusual amount
- Unusual location
- Unusual frequency
- Multiple failed payments
- Device change
- IP change
- Velocity anomaly
- Account takeover indicators

### Models

Start with:

- Isolation Forest

Then experiment with:

- XGBoost
- Random Forest
- Neural Networks

---

## Phase 11 — Merchant Portal

**Duration:** 1 week

Now make it a real SaaS platform.

### Merchant Dashboard

- Overview
- Customers
- Plans
- Subscriptions
- Payments
- Invoices
- Revenue
- Refunds
- Failed Payments
- Fraud
- Analytics
- Webhooks
- API Keys
- Settings

### Merchant Can Create Plans

| Plan | Price |
|---|---|
| Basic | ₹499/month |
| Pro | ₹999/month |
| Enterprise | ₹2,499/month |

Customers can subscribe.

---

## Phase 12 — Developer API

**Duration:** 1 week

This is a very valuable addition for your backend portfolio. Allow merchants to integrate your platform into their own applications.

**Example:**

```
POST /api/v1/customers
POST /api/v1/plans
POST /api/v1/subscriptions
POST /api/v1/payments
GET  /api/v1/invoices
POST /api/v1/refunds
```

### Authentication

API Key + Secret Key

### Add

- Rate limiting
- API versioning
- Request validation
- Idempotency
- API logs

---

## Phase 13 — Blockchain Integration ⛓️

**Duration:** 2 weeks

Only after everything above works.

Use: **Stellar + Soroban**

### Implement

```
Wallet Connection
       ↓
Wallet Verification
       ↓
Subscription Authorization
       ↓
Soroban Smart Contract
       ↓
Recurring Payment
```

### Support

- XLM
- USDC
- Stellar Assets

### Payment Method Selection

```
Payment Method

○ Card
○ Bank
○ Crypto Wallet
```

This gives your project a Web2 + Web3 architecture.

---

## Phase 14 — Security

**Duration:** ongoing

### Implement

- JWT security
- RBAC
- Rate limiting
- CORS
- CSRF protection
- Input validation
- SQL injection protection
- Encryption
- Secrets management
- Audit logs
- API authentication
- Webhook signature verification
- Idempotency keys

### For Payments

Never store raw card details yourself. Use the payment provider's tokenization.
---

## Phase 15 — Testing

### Create

- Unit Tests
- Integration Tests
- API Tests
- E2E Tests
- Smart Contract Tests
- ML Tests

**Example:**

```
tests/
├── unit/
├── integration/
├── e2e/
├── payments/
├── fraud/
└── contracts/
```

**Target:** >80% backend coverage for the important business logic.

---

## Phase 16 — CI/CD

GitHub Actions

### Every PR

```
Push
 ↓
Lint
 ↓
Type Check
 ↓
Unit Tests
 ↓
Integration Tests
 ↓
Security Scan
 ↓
Build
```

### On `main`

```
main
 ↓
Build Docker Images
 ↓
Deploy
 ↓
Health Check
```

---

## Phase 17 — Deployment

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render / Railway |
| PostgreSQL | Supabase |
| Redis | Upstash |
| AI Service | Render |
| ML Service | Render |
| Docker | Backend services |
| GitHub | CI/CD |

Later you could migrate the entire infrastructure to AWS if you want to demonstrate cloud architecture.
