"""Text classifier and explainable, separate heuristic warning indicators."""
import json
import re
from pathlib import Path
import joblib

ROOT = Path(__file__).resolve().parent
MODEL = joblib.load(ROOT / "spam_model.joblib")
METRICS = json.loads((ROOT / "metrics.json").read_text(encoding="utf-8"))

# These independent cues are not a validated scam detector, and do not alter the model.
RULES = [
    ("urgency", "Urgency or pressure", r"\b(urgent|immediately|act now|last chance|limited time|final warning|within \d+ (hours?|minutes?)|expires? today|suspend(?:ed)?)\b",
     "Pressure can discourage verification. Pause before responding."),
    ("reward", "Prize or reward", r"\b(congratulations|winner|won|prize|reward|claim|jackpot|free gift|cash prize)\b",
     "Unexpected rewards may be used as bait."),
    ("payment", "Payment or money request", r"\b(transfer|pay|fee|payment|bank account|gift card|bitcoin|crypto|deposit|refund)\b|[$£€]\s?\d",
     "Verify payment requests using an independently known contact."),
    ("credentials", "Sensitive information request", r"\b(otp|one[- ]time (?:code|password)|password|pin|verification code|credit card|bank details)\b",
     "Do not share passwords, verification codes or financial details."),
    ("link", "Link in message", r"https?://|\bwww\.|\b(?:bit\.ly|tinyurl\.com|t\.co)/",
     "A link alone does not prove spam. Avoid opening suspicious links."),
    ("impersonation", "Account or delivery claim", r"\b(your account|delivery failed|parcel held|account suspended|security alert|verify your identity|update your details)\b",
     "Check the claim directly through the official app or website."),
]


def detect_indicators(message):
    return [
        {"id": key, "title": title, "advice": advice}
        for key, title, regex, advice in RULES if re.search(regex, message, re.IGNORECASE)
    ]


def analyze(message):
    score = float(MODEL.predict_proba([message])[0, 1])
    label = "spam" if score >= 0.5 else "ham"
    indicators = detect_indicators(message)
    return {
        "label": label,
        "spam_score": score,
        "ham_score": 1 - score,
        "indicators": indicators,
        "review_recommended": label == "spam" or bool(indicators),
        "characters": len(message),
        "words": len(message.split()),
    }
