# System design summary
Browser → React SPA → Express REST API → Prisma → MySQL. Express → FastAPI (`GET /research/summary`, read-only, 4 s timeout; outage returns `503 AI_SERVICE_UNAVAILABLE` and the rest of the app keeps working).
- **Auth:** bcrypt (cost 12); JWT in an HttpOnly SameSite cookie; user and role re-read from the DB on every request; generic login errors; auth rate limit; CSRF header `X-Requested-With: pocket-gyna` on mutating requests; exact-origin CORS; Helmet.
- **Ownership:** `userId` always comes from the session; other users' journal rows return 404.
- **Articles:** DRAFT by default; publishing needs `reviewStatus=REVIEWED` + `reviewedBy` + `reviewedAt`; editing a live article returns it to draft/unreviewed.
- **Audit:** admin actions, exports, deletions, demo reset; never journal text, bodies, tokens or passwords.
- **Demo reset:** deletes only `users.isDemo=true` (cascade) and recreates the synthetic set; needs `DEMO_MODE=true` and typed confirmation.
- **Payments:** mock only by default (amount 0); HMAC-SHA512 webhook verification when configured.
