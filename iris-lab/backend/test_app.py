"""Run with python -m unittest -v in backend/."""
import unittest
from app import app
from model import FEATURES, SAMPLES, METRICS


class IrisApiTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, {"status": "ok"})

    def test_metrics(self):
        response = self.client.get("/api/model")
        self.assertEqual(response.status_code, 200)
        data = response.json
        self.assertEqual(data["training_samples"] + data["test_samples"], data["total_samples"])
        self.assertEqual(sum(map(sum, data["confusion_matrix"])), data["test_samples"])
        self.assertGreaterEqual(data["accuracy"], 0.9)

    def test_each_example_and_probabilities(self):
        for sample in SAMPLES:
            with self.subTest(species=sample["name"]):
                values = dict(zip([f["key"] for f in FEATURES], sample["values"]))
                response = self.client.post("/api/predict", json=values)
                self.assertEqual(response.status_code, 200)
                result = response.json
                self.assertEqual(result["species"], sample["name"])
                self.assertAlmostEqual(sum(row["probability"] for row in result["probabilities"]), 1.0)
                self.assertAlmostEqual(result["confidence"], max(row["probability"] for row in result["probabilities"]))

    def test_invalid_values(self):
        valid = dict(zip([f["key"] for f in FEATURES], SAMPLES[0]["values"]))
        for invalid in [None, "5.1", True, -3, float("nan"), float("inf")]:
            with self.subTest(invalid=invalid):
                response = self.client.post("/api/predict", json={**valid, "sepal_length": invalid})
                self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.post("/api/predict", json={}).status_code, 400)
        self.assertEqual(self.client.post("/api/predict", data="not JSON").status_code, 400)

    def test_large_payload(self):
        response = self.client.post("/api/predict", data="x" * (17 * 1024), content_type="application/json")
        self.assertEqual(response.status_code, 413)


if __name__ == "__main__":
    unittest.main()
