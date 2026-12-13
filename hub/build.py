"""Build the Hugging Face release locally without model calls."""
import csv
import gzip
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ['protocol', 'benchmark_id', 'source', 'label', 'generic', 'logreg',
          'max', 'ast10', 'AST01', 'AST02', 'AST03', 'AST04', 'AST05']


def build(dest, cover):
    dest = Path(dest)
    for kind in ('dataset', 'space'):
        shutil.copytree(ROOT / 'hub' / kind, dest / kind, dirs_exist_ok=True)
        for name in ('THIRD_PARTY_NOTICES.md', 'REFERENCES.bib', 'CITATION.cff'):
            shutil.copy(ROOT / name, dest / kind)
    for path in (ROOT / 'site').iterdir():
        if path.suffix in {'.html', '.css', '.js', '.json'}:
            shutil.copy(path, dest / 'space')
    # Transport the large score file below the connector's upload limit.
    space = dest / 'space'
    data = space / 'data.json'
    (space / 'scores.bin').write_bytes(gzip.compress(data.read_bytes(), mtime=0))
    data.unlink()
    js = space / 'dashboard.js'
    js.write_text(js.read_text().replace(
        'fetch("data.json").then(r=>r.json())',
        'fetch("scores.bin").then(r=>new Response(r.body.pipeThrough('
        'new DecompressionStream("gzip"))).json())'
    ).replace('href="data.json"', 'href="https://snehalvartak.github.io/skill-verdict-bench/data.json"')
      .replace('check that data.json', 'check that scores.bin'))
    shutil.copy(ROOT / 'LICENSE', dest / 'space')
    shutil.copy(ROOT / 'docs/hugging-face.md', dest / 'space/article.md')
    shutil.copy(cover, space / 'cover.webp')
    subprocess.run([
        'pandoc', '-f', 'gfm', '--no-highlight', '--metadata', 'title=Skill Verdict Bench', '--template', ROOT / 'hub/template.html',
        space / 'article.md', '-o', space / 'article.html'
    ], check=True)
    index = space / 'index.html'
    index.write_text(index.read_text().replace(
        '<footer>', '<footer><a href="article.html">Read the study</a>'
    ))
    groups = json.loads((ROOT / 'site/data.json').read_text())['protocols']
    with (dest / 'dataset/predictions.csv').open('w', newline='') as out:
        writer = csv.writer(out, lineterminator='\n')
        writer.writerow(FIELDS)
        for protocol, group in groups.items():
            for r in group['skills']:
                writer.writerow([protocol, r['id'], r['src'], r['y'],
                                 *(r['s'][k] for k in FIELDS[4:])])


if __name__ == '__main__':
    import sys
    build(sys.argv[1], sys.argv[2])
