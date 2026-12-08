# API (base `/api`)
Success `{success:true,data,meta?}` · Error `{success:false,error:{code,message,details?}}`. Mutating requests need header `X-Requested-With: pocket-gyna`.

| Endpoint | Access |
|---|---|
| `GET /health`, `GET /settings/public` | Public |
| `POST /auth/login`, `POST /auth/register` (disabled by default) | Public |
| `POST /auth/logout`, `GET /auth/me` | Auth |
| `PATCH /users/me`, `DELETE /users/me` (password) | Auth |
| `GET /consent`, `PUT /consent/research` | Auth |
| `GET/POST /journal/entries`, `PATCH/DELETE /journal/entries/:id`, `GET /journal/export` | Auth, own data only |
| `GET /education/categories`, `/education/articles?q&category&page`, `/education/articles/:slug` | Public, PUBLISHED only |
| `GET /plans` | Public |
| `GET /subscriptions/me`, `POST /subscriptions/mock-checkout`, `POST /subscriptions/cancel` | Auth |
| `POST /payments/paystack/webhook` | Signature-verified, only when `PAYMENT_MODE=paystack` |
| `GET /admin/overview`, `GET /admin/audit-logs` | Admin |
| `GET/POST /admin/articles`, `PATCH /admin/articles/:id` | Admin |
| `GET /admin/ai-research/summary` | Admin |
| `GET /admin/demo/status`, `PATCH /admin/demo/sponsor`, `POST /admin/demo/reset` `{confirm:"RESET DEMO DATA"}` | Admin |
