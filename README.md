# Pocket Gyna AI

*Know. Care. Thrive.* An AI-assisted reproductive-health **education** and **experimental research** web platform (expo MVP).

> **Not a medical device.** It does not diagnose, detect, confirm, rule out or predict any condition, shows no personal risk score, and has no public prediction endpoint. Expo data is synthetic. See [Safety rules](#safety-rules).

```
client/      React + Vite + Tailwind SPA          (port 5173)
server/      Node.js + Express + Prisma + MySQL   (port 3000)
ai-service/  FastAPI read-only research report    (port 8000)
docs/        System design, API, data dictionary
```

## Quick start (local)

Requirements: Node.js 20+ (LTS), npm, Python 3.11+, MySQL 8 (or `docker compose up -d`).

```bash
# 1. Database (skip if you use your own MySQL)
docker compose up -d

# 2. Backend
cd server
cp .env.example .env          # edit DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install                   # also runs `prisma generate`
npx prisma migrate dev        # applies the committed migration
npm run db:seed               # plans, draft articles, admin (from env), synthetic demo users
npm run dev                   # http://localhost:3000

# 3. AI research service (optional: the app works without it)
cd ../ai-service
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 4. Frontend
cd ../client
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Example `DATABASE_URL` for the compose file: `mysql://pocket:change-me-locally@localhost:3306/pocket_gyna`.
Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

### Demo accounts (synthetic)

| Role | Login | Password |
|------|-------|----------|
| Admin | `ADMIN_EMAIL` from `server/.env` | `ADMIN_PASSWORD` (12+ chars; never hard-coded) |
| User | `demo.one@example.test`, `demo.two@example.test` | `DemoPass#2026` (override with `DEMO_USER_PASSWORD`) |

### Empty education library?
Articles are seeded as **DRAFT** and public pages show only **PUBLISHED** ones. Options:
1. **Proper:** log in as admin, open *Articles*, have a qualified reviewer check each article, add references, set *Reviewed* with reviewer name and date, then **Publish**.
2. **Demo only:** `SEED_PUBLISH_DEMO_ARTICLES=true npm run db:seed` publishes them as **UNREVIEWED**; the UI shows "Not yet reviewed" banners and nothing claims clinician review.

## Tests, lint, build

```bash
# Server: needs an EMPTY database whose name ends in _test (the suite refuses any other name)
mysql -uroot -e "CREATE DATABASE pocket_gyna_test"
cd server && DATABASE_URL=mysql://USER:PASS@localhost:3306/pocket_gyna_test npx prisma migrate deploy
TEST_DATABASE_URL=mysql://USER:PASS@localhost:3306/pocket_gyna_test npm test     # 24 tests
npm run lint

cd ../ai-service && python -m pytest -q                                          # 12 tests (synthetic data)
cd ../client && npm test && npm run lint && npm run build                        # 6 tests
```

## Environment variables

| Variable | Where | Default | Notes |
|----------|-------|---------|-------|
| `VITE_API_BASE_URL` | client | `http://localhost:3000/api` | Only `VITE_*` reach the browser; no secrets |
| `DATABASE_URL` | server | n/a | `mysql://USER:PASSWORD@host:3306/db` |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | server | n/a, `1d` | Prod: 32+ random chars (enforced) |
| `CLIENT_ORIGIN` | server | `http://localhost:5173` | Exact CORS origin |
| `COOKIE_SECURE`, `COOKIE_SAME_SITE` | server | `false`, `lax` | Prod: `true` (enforced) |
| `AI_SERVICE_URL` | server | `http://localhost:8000` | |
| `DEMO_MODE` | server | `true` | Enables demo reset and the expo banner |
| `ALLOW_PUBLIC_REGISTRATION` | server | `false` | Keep off for the expo |
| `SPONSOR_PLACEHOLDER_ENABLED` | server | `true` | Initial value; admin can toggle |
| `PAYMENT_MODE` | server | `mock` | `paystack` needs `PAYSTACK_SECRET_KEY` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seed | unset | Admin created only if both set |
| `DATASET_B_PATH`, `REPORTS_DIR` | ai-service | `./data/...`, `./reports` | Training pipeline |

## AI research service

Read-only: `GET /health`, `GET /research/summary`. **No** `/predict` or `/diagnose` exists (tests assert this).
`ai-service/reports/research_summary.json` is the output of the reproducible pipeline run on Dataset B (10,000 rows; 4,079 positive / 5,921 negative; ages 18-49; no missing values or duplicate rows). Figures are 5-fold cross-validation means on the 80% training split, plus a single evaluation on the 20% held-out test split (2,000 rows). All three baselines reach ROC-AUC of about 0.64-0.66, and Logistic Regression and Random Forest are statistically tied, so discrimination is modest. **Experimental research only, not clinically validated.** To regenerate it, put your own copy of the CSVs in `ai-service/data/` (git-ignored) and run:

```bash
cd ai-service && mkdir -p data    # put structured_endometriosis_data.csv in data/ (git-ignored)
python -m training.audit_dataset
python -m training.train_models
python -m training.evaluate_models     # overwrites reports/research_summary.json with reproducible results
```
Dataset A is audit-only (`--dataset-a PATH`) and is never trained on or merged.

## Payments
Default `PAYMENT_MODE=mock`: checkout creates a clearly labelled **demo** subscription and a payment of amount **0**. Nothing is charged. A signature-verified Paystack webhook exists but **no live checkout flow is implemented**, so live payments remain disabled.

## Safety rules
Educational/research prototype only. No diagnosis, prescriptions or treatment advice. No visitor health data (registration off; synthetic accounts). No health-targeted ads; the sponsor placeholder is non-personalised, labelled, switchable, and absent from journal/screening pages. No invented clinical validation, partnerships, endorsements, user counts or model performance. Articles stay DRAFT until a qualified reviewer approves them. Under-18 accounts are not supported. Security features are not a claim of legal or regulatory compliance; Kenya-specific privacy, child-data and clinical review is required before production.

## Deployment checklist
Provision MySQL (restricted network) · set secrets in host env · `NODE_ENV=production`, strong `JWT_SECRET`, exact `CLIENT_ORIGIN`, `COOKIE_SECURE=true`, HTTPS · `npx prisma migrate deploy` (never `migrate dev`) · `npm run db:seed` with a strong `ADMIN_PASSWORD` · build client with the real `VITE_API_BASE_URL` (`npm run build`, serve `dist/`) · deploy API and AI service · verify CORS, auth, role checks, journal ownership, backups, logs · keep registration disabled.

## Known notes
- The init migration was written to match `schema.prisma` and verified by applying it to a clean MariaDB 10.11 and running the full server test-suite. Prisma's own migrate engine could not run where this was built. On your machine run `npx prisma migrate dev`; if it reports drift, regenerate on an empty DB with `npx prisma migrate dev --name init` and keep the generated SQL.
- Layout was checked in headless Chromium at 360, 390, 768 and 1280 px across 12 pages (user and admin views): no horizontal overflow. Still do a quick check on a real phone before the expo.
- Prepare a backup screen recording and run everything locally/offline for the demo.
