"""Train a reproducible iris classifier and report held-out evaluation metrics."""
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = [
    {"key": "sepal_length", "label": "Sepal length", "min": 4.0, "max": 8.0, "step": 0.1},
    {"key": "sepal_width", "label": "Sepal width", "min": 2.0, "max": 4.5, "step": 0.1},
    {"key": "petal_length", "label": "Petal length", "min": 1.0, "max": 7.0, "step": 0.1},
    {"key": "petal_width", "label": "Petal width", "min": 0.1, "max": 2.5, "step": 0.1},
]
SPECIES = ["Setosa", "Versicolor", "Virginica"]
SAMPLES = [
    {"name": "Setosa", "values": [5.1, 3.5, 1.4, 0.2]},
    {"name": "Versicolor", "values": [6.0, 2.7, 4.5, 1.5]},
    {"name": "Virginica", "values": [6.5, 3.0, 5.8, 2.2]},
]


def train_model():
    dataset = load_iris()
    x_train, x_test, y_train, y_test = train_test_split(
        dataset.data, dataset.target, test_size=0.2, random_state=42,
        stratify=dataset.target,
    )
    # The scaler learns statistics from the training set only.
    model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000, random_state=42))
    model.fit(x_train, y_train)
    predicted = model.predict(x_test)
    metrics = {
        "model": "Logistic regression",
        "dataset": "Iris (scikit-learn)",
        "total_samples": len(dataset.data),
        "training_samples": len(x_train),
        "test_samples": len(x_test),
        "accuracy": float(accuracy_score(y_test, predicted)),
        "macro_f1": float(f1_score(y_test, predicted, average="macro")),
        "confusion_matrix": confusion_matrix(y_test, predicted, labels=[0, 1, 2]).tolist(),
        "species": SPECIES,
        "features": FEATURES,
        "samples": SAMPLES,
    }
    return model, metrics


MODEL, METRICS = train_model()


def predict_species(values):
    """Return predicted species and one probability per species."""
    prediction = int(MODEL.predict([values])[0])
    probabilities = MODEL.predict_proba([values])[0]
    return {
        "species": SPECIES[prediction],
        "confidence": float(probabilities[prediction]),
        "probabilities": [
            {"species": SPECIES[int(label)], "probability": float(probability)}
            for label, probability in zip(MODEL.classes_, probabilities)
        ],
    }
