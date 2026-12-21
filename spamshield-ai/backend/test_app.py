"""API and model regression tests: python -m unittest -v."""
import unittest
from app import app
from detector import detect_indicators


class SpamShieldTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health(self):
        self.assertEqual(self.client.get("/api/health").json, {"status": "ok"})

    def test_metrics_integrity(self):
        data = self.client.get("/api/metrics").json
        self.assertEqual(data["training_samples"] + data["test_samples"], data["unique_records"])
        self.assertEqual(sum(map(sum, data["confusion_matrix"])), data["test_samples"])
        self.assertGreater(data["f1"], 0.75)

    def test_spam_example(self):
        data = self.client.post("/api/analyze", json={"message": "Congratulations! You have won a cash prize. Call now to claim your FREE reward."}).json
        self.assertEqual(data["label"], "spam")
        self.assertGreaterEqual(data["spam_score"], 0.5)
        self.assertAlmostEqual(data["spam_score"] + data["ham_score"], 1.0)
        self.assertIn("reward", [item["id"] for item in data["indicators"]])

    def test_regular_example(self):
        data = self.client.post("/api/analyze", json={"message": "Hey, are we still meeting at the library after class?"}).json
        self.assertEqual(data["label"], "ham")
        self.assertLess(data["spam_score"], 0.5)

    def test_indicator_is_independent(self):
        cues = detect_indicators("Urgent: your account is suspended. Send your verification code. http://example.invalid")
        self.assertTrue({"urgency", "credentials", "link", "impersonation"}.issubset({c["id"] for c in cues}))

    def test_invalid_input(self):
        for bad in [{}, {"message": 12}, {"message": "  "}, {"message": "x" * 2001}]:
            self.assertEqual(self.client.post("/api/analyze", json=bad).status_code, 400)

    def test_oversized_request(self):
        self.assertEqual(self.client.post("/api/analyze", data="x" * (34 * 1024), content_type="application/json").status_code, 413)


if __name__ == "__main__":
    unittest.main()
