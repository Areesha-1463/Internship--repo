"""Download the UCI corpus, train an NLP classifier and save evaluation metrics.

Run: python train.py
The raw dataset is not distributed with the application.
"""
import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score,
                             precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "SMSSpamCollection"
MODEL = ROOT / "spam_model.joblib"
METRICS = ROOT / "metrics.json"
SOURCE = "https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip"


def load_corpus():
    if not DATA.is_file():
        DATA.parent.mkdir(exist_ok=True)
        with urlopen(SOURCE, timeout=60) as response:
            archive = ZipFile(io.BytesIO(response.read()))
            DATA.write_bytes(archive.read("SMSSpamCollection"))
    records = []
    for line in DATA.read_text(encoding="utf-8").splitlines():
        label, sep, message = line.partition("\t")
        if sep and label in {"ham", "spam"} and message.strip():
            records.append((message.strip(), int(label == "spam")))
    # Deduplicate normalized text. Drop ambiguous messages with conflicting labels.
    groups = {}
    for message, label in records:
        key = " ".join(message.casefold().split())
        if key not in groups:
            groups[key] = (message, set())
        groups[key][1].add(label)
    clean = [(message, next(iter(labels))) for message, labels in groups.values() if len(labels) == 1]
    return records, clean


def train():
    records, clean = load_corpus()
    messages, labels = zip(*clean)
    x_train, x_test, y_train, y_test = train_test_split(
        list(messages), list(labels), test_size=0.2, random_state=42, stratify=labels
    )
    # Feature vocabulary, IDF weights and classifier are fitted only on training data.
    pipeline = Pipeline([
        ("features", FeatureUnion([
            ("word", TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True,
                                     strip_accents="unicode", max_features=12000)),
            ("char", TfidfVectorizer(analyzer="char", ngram_range=(3, 5), min_df=3,
                                     sublinear_tf=True, max_features=18000)),
        ])),
        ("classifier", LogisticRegression(C=4, class_weight="balanced", max_iter=1000,
                                          random_state=42)),
    ])
    pipeline.fit(x_train, y_train)
    predictions = pipeline.predict(x_test)
    scores = pipeline.predict_proba(x_test)[:, 1]
    metrics = {
        "dataset": "UCI SMS Spam Collection",
        "source": "https://doi.org/10.24432/C5CC84",
        "raw_records": len(records),
        "unique_records": len(clean),
        "training_samples": len(x_train),
        "test_samples": len(x_test),
        "spam_messages": sum(labels),
        "ham_messages": len(labels) - sum(labels),
        "accuracy": float(accuracy_score(y_test, predictions)),
        "precision": float(precision_score(y_test, predictions, zero_division=0)),
        "recall": float(recall_score(y_test, predictions, zero_division=0)),
        "f1": float(f1_score(y_test, predictions, zero_division=0)),
        "roc_auc": float(roc_auc_score(y_test, scores)),
        "confusion_matrix": confusion_matrix(y_test, predictions, labels=[0, 1]).tolist(),
        "algorithm": "Logistic regression",
        "features": "Word and character TF-IDF",
        "threshold": 0.5,
        "split_seed": 42,
    }
    # Only load this trusted local artifact, never a model uploaded from an unknown source.
    joblib.dump(pipeline, MODEL, compress=3)
    METRICS.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    train()
