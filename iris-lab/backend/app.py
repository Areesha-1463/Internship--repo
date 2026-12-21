"""Flask API for IrisLab. Run with python app.py from the backend directory."""
import math
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from model import FEATURES, METRICS, predict_species

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024


@app.get("/api/health")
def health():
    return jsonify(status="ok")


@app.get("/api/model")
def model_info():
    return jsonify(METRICS)


@app.post("/api/predict")
def predict():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error="Send a JSON object containing the four measurements."), 400
    values = []
    for feature in FEATURES:
        key = feature["key"]
        value = payload.get(key)
        # bool subclasses int in Python, so reject it explicitly.
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return jsonify(error=f"{feature['label']} must be a number."), 400
        if not (feature["min"] <= value <= feature["max"]) or not math.isfinite(value):
            return jsonify(error=f"{feature['label']} must be between {feature['min']} and {feature['max']} cm."), 400
        values.append(float(value))
    return jsonify(predict_species(values))


@app.get("/")
def index():
    if not (DIST / "index.html").is_file():
        return jsonify(message="API is running. Start the Vite frontend or run npm run build."), 200
    return send_from_directory(DIST, "index.html")


@app.get("/assets/<path:filename>")
def assets(filename):
    return send_from_directory(DIST / "assets", filename)


@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="Request body is too large."), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
