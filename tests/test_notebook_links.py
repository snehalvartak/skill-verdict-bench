import json
from pathlib import Path


def test_preview_links_directly_to_results():
    # Hugging Face sandboxes the notebook. The Hub Space wrapper denies framing.
    dataset = Path(__file__).resolve().parents[1] / "hub/dataset"
    notebook = json.loads((dataset / "reproduce.ipynb").read_text())
    intro = "".join(notebook["cells"][0]["source"])
    link = "[Interactive dashboard](https://snehalvartak.github.io/skill-verdict-bench/results.html)"
    assert link in intro and link in (dataset / "README.md").read_text()
    assert "huggingface.co/spaces/" not in intro
