"""Check the lightweight homepage against the published experiment rows."""
import json
import re
from pathlib import Path

SITE = Path(__file__).resolve().parents[1] / "site"


def test_overview_rates():
    protocols = json.loads((SITE / "data.json").read_text())["protocols"]
    script = (SITE / "overview.js").read_text()
    for key, group in protocols.items():
        block = script.split(f"\n  {key}: {{", 1)[1].split("}", 1)[0]
        assert f"{len(group['skills']):,} skills" in block
        for method, detected, false_alarm in [
            ("logreg", "five", "falseFive"), ("generic", "one", "falseOne")
        ]:
            cutoff = group["thresholds"][method]["fpr05"]
            for label, field, decimals in [(1, detected, 0), (0, false_alarm, 1)]:
                scores = [row["s"][method] for row in group["skills"]
                          if row["y"] == label and row["s"][method] is not None]
                rate = 100 * sum(score >= cutoff for score in scores) / len(scores)
                value = re.search(rf"\b{field}: ([\d.]+)", block)
                assert value and float(value[1]) == round(rate, decimals)
