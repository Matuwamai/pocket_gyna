# Trained model artefacts (NOT committed)

`training/train_models.py` writes `*.joblib` files here. They are git-ignored because they are derived from private data.
No endpoint in this repository loads them to score a person: the service only serves the report JSON.
