# Datasets (NOT committed to Git)

Place the research CSV files here **locally**. This folder is git-ignored except for this README.

| File | Use |
|------|-----|
| `structured_endometriosis_data.csv` (Dataset B) | Primary baseline research dataset. Adults only (18-49). |
| `endometriosis_dataset_1000.csv` (Dataset A) | **Audit only.** Label meanings are unresolved; never train on it or merge it with Dataset B. |

Before using real hospital-origin data, confirm its diagnostic reference standard, provenance, permissions and whether rows are one-per-patient.
Never commit CSVs, database dumps or trained model files.
