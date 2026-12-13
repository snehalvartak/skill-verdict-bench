# Hugging Face release

The [Space](https://huggingface.co/spaces/snehal-vartak/skill-verdict-bench) serves the dashboard and a static [article](https://snehal-vartak-skill-verdict-bench.static.hf.space/article.html). The [dataset](https://huggingface.co/datasets/snehal-vartak/skill-verdict-bench-predictions) hosts the project predictions and notebook.

With Python 3.11+ and Pandoc installed, build into a fresh directory from the repository root.

```sh
curl -fL https://huggingface.co/spaces/snehal-vartak/skill-verdict-bench/resolve/main/cover.webp -o /tmp/cover.webp
python hub/build.py /tmp/svb-release /tmp/cover.webp
python -m http.server 8080 --directory /tmp/svb-release/space
```

The build creates separate space and dataset directories. It compresses the dashboard JSON for transfer. The static app decompresses it in the browser with DecompressionStream. The CSV includes only experiment 005 project scores. The notebook can read the adjacent CSV offline. Recheck the article, attribution and notebook assertions before changing the input snapshot.
