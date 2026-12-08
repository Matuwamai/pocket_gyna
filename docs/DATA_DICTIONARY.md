# Data dictionary
Tables (Prisma models in `server/prisma/schema.prisma`): `users`, `consent_records`, `journal_entries`, `article_categories`, `articles`, `plans`, `subscriptions`, `payments`, `audit_logs`, `model_runs`, `app_settings`.

**Journal:** `entryDate` (date), `cycleStartDate?`, `flowLevel?` NONE|LIGHT|MEDIUM|HEAVY|UNKNOWN, `symptoms` JSON array of CRAMPS, PELVIC_PAIN, BACK_PAIN, FATIGUE, HEADACHE, BLOATING, NAUSEA, PAINFUL_BOWEL_MOVEMENT, PAINFUL_URINATION, OTHER, NONE (NONE is exclusive), `painSeverity?` 0-10, `notes?` up to 1000 chars.

**Dataset B** (`Age, Menstrual_Irregularity, Chronic_Pain_Level, Hormone_Level_Abnormality, Infertility, BMI, Diagnosis`; 0=negative, 1=positive as reported by the project owner; adults 18-49; no patient ID so independence is unverified). **Dataset A:** audit only; labels 1/2 have no documented meaning.
