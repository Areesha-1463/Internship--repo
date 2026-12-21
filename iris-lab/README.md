# IrisLab — Flower Species Classifier

An interactive machine learning project built for an AI & Machine Learning internship. IrisLab predicts the species of an iris flower from four measurements using **React**, **Flask**, and **scikit-learn**.

## Features

- Responsive React dashboard with four adjustable measurement sliders and example inputs.
- Flask REST API that validates measurements and returns a predicted species with all three class probabilities.
- Actual scikit-learn model trained when the backend starts, with no external API or API key.
- Held-out accuracy, macro F1 score, confusion matrix, and recent prediction history.
- Automated API tests for valid, invalid, and oversized requests.

## How it works

```mermaid
flowchart LR
    A[React: measurement inputs] -->|POST /api/predict| B[Flask API]
    B --> C[Validate measurements]
    C --> D[StandardScaler]
    D --> E[Logistic Regression]
    E -->|Species and probabilities| B
    B -->|JSON response| A
```

The built-in Iris dataset contains 150 labeled samples representing three species: Setosa, Versicolor, and Virginica. Each sample contains sepal length, sepal width, petal length, and petal width in centimeters.

The model uses a stratified 80/20 train/test split with random state 42. Feature scaling and model fitting are performed on the training data only. The held-out test data is used for evaluation.

### Measured results

| Metric | Value |
| --- | ---: |
| Training samples | 120 |
| Test samples | 30 |
| Test accuracy | 93.33% (28/30 correct) |
| Macro F1 score | 93.33% |

Confusion matrix (actual rows, predicted columns):

| | Setosa | Versicolor | Virginica |
| --- | ---: | ---: | ---: |
| Setosa | 10 | 0 | 0 |
| Versicolor | 0 | 9 | 1 |
| Virginica | 0 | 1 | 9 |

These scores are from one reproducible dataset split, not a guarantee of accuracy on new flowers. The model is an educational demonstration and recognizes only the three Iris classes. Inputs are restricted to approximate ranges represented by the dataset.

## Run locally

Prerequisites: Python 3.11+, Node.js 20.19+ or 22.12+ and npm.

Clone this repository and enter the project directory:

```sh
git clone https://github.com/Areesha-1463/Internship--repo.git
cd Internship--repo/iris-lab
```

### Terminal 1 — Python backend

```sh
cd backend
python -m venv .venv
```

Activate the environment:

- Windows PowerShell: ` .\.venv\Scripts\Activate.ps1 `
- macOS / Linux: `source .venv/bin/activate`

```sh
python -m pip install -r requirements.txt
python app.py
```

Flask listens at http://127.0.0.1:5000.

### Terminal 2 — React frontend

From the project root:

```sh
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints (normally http://localhost:5173). Select an example or change the measurements, then click **Predict species**.

### Optional: serve the production build using Flask

```sh
cd frontend
npm ci
npm run build
cd ../backend
python app.py
```

Visit http://127.0.0.1:5000. Flask's built-in server is suitable for local development, not public production deployment.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/health | Connection status |
| GET | /api/model | Evaluation metrics, features, sample data |
| POST | /api/predict | Validate input and predict one species |

Example request:

```json
{
  "sepal_length": 5.1,
  "sepal_width": 3.5,
  "petal_length": 1.4,
  "petal_width": 0.2
}
```

The prediction endpoint responds with a species string, a confidence number from 0 to 1, and a list of species/probability objects. Invalid requests return HTTP 400 and a JSON error message.

## Project structure

```text
iris-lab/
├── backend/
│   ├── app.py
│   ├── model.py
│   ├── requirements.txt
│   └── test_app.py
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Tests

In an activated Python environment, from `backend/`:

```sh
python -m unittest -v
```

In `frontend/`, `npm ci && npm run build` checks the React production build.

## Learning notes

- **React:** controlled inputs, component state, asynchronous requests, responsive layouts.
- **Flask:** routes, JSON responses, request validation, and REST integration.
- **ML:** preprocessing, multi-class classification, train/test splitting, prediction probabilities, and confusion matrices.

Dataset: the bundled Iris dataset in scikit-learn, originally associated with R. A. Fisher's iris classification study. The project uses the dataset directly via `sklearn.datasets.load_iris`, so no separate dataset download is required.
