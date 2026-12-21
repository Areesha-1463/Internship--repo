"""SpamShield Flask REST API. Local development only."""
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from detector import METRICS, analyze

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
MAX_LENGTH = 2000
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 32 * 1024


@app.get("/api/health")
def health():
    return jsonify(status="ok")


@app.get("/api/metrics")
def metrics():
    return jsonify(METRICS)


@app.post("/api/analyze")
def analyze_message():
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("message"), str):
        return jsonify(error="Send a JSON object with a message string."), 400
    message = data["message"].strip()
    if not message:
        return jsonify(error="Enter a message to analyze."), 400
    if len(message) > MAX_LENGTH:
        return jsonify(error=f"Message must be {MAX_LENGTH} characters or fewer."), 400
    return jsonify(analyze(message))


@app.get("/")
def index():
    if not (DIST / "index.html").exists():
        return jsonify(message="SpamShield API ready. Start the React frontend."), 200
    return send_from_directory(DIST, "index.html")


@app.get("/assets/<path:filename>")
def assets(filename):
    return send_from_directory(DIST / "assets", filename)


@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="Request is too large."), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
