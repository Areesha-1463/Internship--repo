# SpamShield AI — Spam and Scam Message Detector

SpamShield AI is a full-stack educational NLP application that estimates the likelihood of SMS spam and identifies common warning indicators in suspicious messages. It uses a real trained machine learning model, rather than an external AI service or a hard-coded prediction.

## Features

- Interactive React message scanner with built-in example messages and character limits
- Python Flask API with input validation and JSON responses
- Word- and character-level TF-IDF features and Logistic Regression
- Estimated spam score, independent warning indicators, and practical verification guidance
- Held-out evaluation dashboard: accuracy, precision, recall, F1 score, ROC-AUC, and confusion matrix
- Session history containing only summary information, not copies of message text
- Seven automated backend tests and a reproducible training script

## Architecture

```mermaid
flowchart LR
    A[React message scanner] -->|POST /api/analyze| B[Flask REST API]
    B --> C[Input validation]
    C --> D[Word and character TF-IDF]
    D --> E[Logistic regression]
    C --> F[Rule-based indicators]
    E --> G[JSON prediction]
    F --> G
    G --> A
```

The classifier learns patterns in labeled SMS messages. TF-IDF converts text into numeric representations based on word and character n-grams, and Logistic Regression produces an estimated spam score. A separate set of regular-expression rules detects indicators such as pressure, unexpected prizes, payment requests, links, and requests for sensitive information. These indicators do not change the learned model's score.

## Dataset and training

The dataset is the public [SMS Spam Collection from the UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/228/sms+spam+collection), cited below.

- 5,574 original SMS records.
- 5,159 records after normalized duplicate grouping and removal of conflicting-label groups.
- Stratified 80/20 train/test split: 4,127 training examples and 1,032 test examples.
- TF-IDF vocabulary, IDF weights, and model parameters learned **only from the training set**.
- Logistic Regression with balanced class weights, four as the regularization parameter C, and random seed 42.

### Test results

These are actual results from the reproducible held-out test split, not guaranteed performance on new messages.

| Metric | Result |
| --- | ---: |
| Accuracy | 99.03% |
| Spam precision | 97.58% |
| Spam recall | 94.53% |
| Spam F1 score | 96.03% |
| ROC-AUC | 0.998 |
| Test samples | 1,032 |

Confusion matrix (rows: actual, columns: predicted):

| Actual / Predicted | Regular | Spam |
| --- | ---: | ---: |
| Regular | 901 | 3 |
| Spam | 7 | 121 |

The raw message corpus is intentionally not included in the repository. The trained artifact and the evaluation JSON are included so the application can run without downloading the dataset again.

## Run the app in VS Code

Requirements: **Python 3.11+**, **Node.js 20.19+ or 22.12+**, npm.

Clone the repository:

```bash
git clone https://github.com/Areesha-1463/Internship--repo.git
cd Internship--repo/spamshield-ai
```

Or download the repository ZIP, extract it, and open the `spamshield-ai` folder in VS Code.

### Terminal 1: Flask backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

On macOS or Linux, use `.venv/bin/python` instead of `.\.venv\Scripts\python.exe`.

The API listens at **http://127.0.0.1:5000**. Leave this terminal running.

### Terminal 2: React frontend (Windows PowerShell)

Open a second VS Code terminal at the `spamshield-ai` project folder.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

On macOS or Linux, use `npm` rather than `npm.cmd`.

Open the URL Vite prints, normally **http://localhost:5173**. Choose an example or paste a message and click **Analyze message**.

### Serve the built React app through Flask

```bash
cd frontend
npm ci
npm run build
```

Start the backend as above, then visit **http://127.0.0.1:5000**. This uses the development server and is not a public production deployment.

## REST API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | /api/health | Confirm API is online |
| GET | /api/metrics | Return evaluation metrics |
| POST | /api/analyze | Analyze one message |

Request:

```json
{"message":"Congratulations! Claim your free cash prize today."}
```

Response fields:

- `label`: `spam` or `ham` (regular).
- `spam_score` and `ham_score`: estimated model probabilities between 0 and 1; these are not calibrated fraud probabilities.
- `indicators`: rule-based warning cues and advice.
- `review_recommended`: true if the label is spam or any rule-based indicator appears.
- `characters` and `words`: message size.

The API validates that the message is a nonempty string of at most 2,000 characters. Invalid requests return HTTP 400.

## Reproduce model training

In the backend virtual environment, run:

```powershell
.\.venv\Scripts\python.exe train.py
```

The script downloads the original UCI dataset if needed, deduplicates it, trains the model, and replaces `spam_model.joblib` and `metrics.json`. Internet access is required only if the dataset has not already been downloaded.

Load only the included trusted local joblib artifact, or regenerate it using the training script. Do not load unknown or externally uploaded pickle/joblib files.

## Tests

From `backend/`, using the virtual environment:

```powershell
.\.venv\Scripts\python.exe -m unittest -v
```

Seven tests cover connection status, metrics consistency, ordinary and spam prediction examples, independent warning cues, invalid input, and oversized requests.

From `frontend/`, `npm ci && npm run build` verifies the React production build.

## Limitations and privacy

This is a machine learning internship project, **not a fraud verification or cybersecurity service**. The training corpus is historical and predominantly English SMS. The classifier may struggle with modern scams, new languages, links, and manipulated text. A low spam score does not prove a message is legitimate; a high score does not prove fraud. Independently verify the sender before paying, opening suspicious links, or sharing information. The app analyzes message text on the Flask backend (locally during development; on the hosting server when deployed). It does not contact the message's links, use a third-party prediction API, or store raw message text in a database. Avoid submitting sensitive information to the hosted demo.

## Data attribution

Almeida, T. & Hidalgo, J. (2011). *SMS Spam Collection* [Dataset]. UCI Machine Learning Repository. [https://doi.org/10.24432/C5CC84](https://doi.org/10.24432/C5CC84). Dataset licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The training process deduplicates messages and learns model features from the dataset. The original corpus is downloaded separately from UCI, not reproduced here.

## Deploy on Vercel

The repository includes a Vercel configuration and a Flask WSGI entrypoint. Import the GitHub repository in Vercel and set:

- Project name: `spamshield-ai` (subject to availability)
- Root directory: `spamshield-ai`
- Framework preset: Flask
- Build command: use the repository configuration (`npm --prefix frontend ci && npm --prefix frontend run build`)
- Output directory: leave at the Flask framework default

Vercel builds the React frontend and runs Flask as a Python function. After deployment, verify the home page, `/api/health`, and a message prediction before sharing the production URL. The project does not require any secret API key.
