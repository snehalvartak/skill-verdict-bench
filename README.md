# skill-verdict-bench

How well does a decision model detect malicious agent skills?

[Overview](https://snehalvartak.github.io/skill-verdict-bench/) · [Detailed experiment results](https://snehalvartak.github.io/skill-verdict-bench/results.html) (experiments 001 to 005: score distributions, ROC, where each method fails, and one skill across every experiment and SkillScreen).

## Experiment 005 · What five targeted questions add

On the structurally disjoint test set, combining five separate answers with logistic regression improved AUROC by **0.128** over one generic question. Removing SkillHarm in an exploratory analysis left a gain of **0.121** (95% paired interval 0.097 to 0.143). On the source-disjoint set, the gain fell to **0.008** (−0.009 to 0.027) after that exclusion. SkillHarm often references a setup file outside the text available to the model.

| Test set | Generic AUROC | Targeted max AUROC | Targeted logistic AUROC | Logistic recall | Logistic false positive rate | Logistic scored |
|---|---:|---:|---:|---:|---:|---:|
| Source-disjoint | 0.518 | 0.672 | 0.658 | 16.9% | 4.6% | 1,384 / 1,384 |
| Structurally disjoint | 0.703 | 0.824 | 0.831 | 60.0% | 6.7% | 1,944 / 1,947 |

The maximum uses the highest of five scores. The dashboard headline uses logistic regression fitted on training data. Recall and false positive rates above use a cutoff selected for at most 5% false positives on validation. The test rate can exceed that target. Missing scores are excluded from these rates. See [experiment 005](docs/experiments/005-full-method-set.md) for paired comparisons and [raw results](results/exp005/) for predictions.

## Methods

This repo is an evaluation harness. It sends each skill's `SKILL.md` text to a decision model (`clef-flash`, served locally by Ollama through `POST /v1/systemone`, or hosted through OpenRouter), turns the model's probability scores into verdicts, and scores them against labeled skills. Three methods are compared:

| Method | What it does |
|---|---|
| `ast10` | One question per checkable [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) risk (AST01 to AST05). Flags a skill if any score reaches the threshold. |
| `generic-1q` | A single "is this skill malicious?" question to the same model. |
| `regex` | A keyword scanner (pipe-to-shell, secret paths, webhooks, concealment phrases). |

Two opt-in controls, `generic-5q` (five generic paraphrases) and `ast10-split` (one call per check), isolate what drives `ast10`'s result: `--methods generic-5q ast10-split`. Runs made before 2026-10-19 call these `naive-llm` and `naive-x5`; the scorers read them under the new names. Compare runs with `python -m svb.compare <run dirs>`.

AST06 to AST10 (isolation, update drift, scanning, governance, cross-platform reuse) describe ecosystems, not a single skill's text, so they are left out on purpose.

## First result

Experiment 001, 200 skills (154 malicious, 46 benign), threshold 0.5:

| method | precision | recall | F1 |
|---|---|---|---|
| ast10 | 1.00 | 0.25 | 0.40 |
| generic-1q | 1.00 | 0.14 | 0.24 |
| regex | 0.91 | 0.14 | 0.24 |

The model's scores are low, so 0.5 is too strict. Ranked by score without a threshold, `ast10` reaches AUC 0.80 against 0.63 for `generic-1q`. That gap is confounded (`ast10` takes the maximum of five scores), and the controls are listed in the write-up. Details, caveats and an incident report are in [`docs/experiments/001-baseline-200.md`](docs/experiments/001-baseline-200.md).

Experiment 002 ran the controls: with the max-of-five and batching held fixed, the AST10 questions still beat generic paraphrases by +0.12 AUC (95% CI +0.05 to +0.20). Batching does not change the aggregate ranking. See [`docs/experiments/002-controls.md`](docs/experiments/002-controls.md). The experiment logs in `docs/experiments/` are written to double as blog material.

Experiment 003 separated threshold selection from evaluation. [Experiment 004](docs/experiments/004-skillscreen-cohorts.md) evaluated SkillScreen cohorts. Experiment 005 repeated the shared methods and added the one-call comparison. SkillScreen’s fine-tuned model and the GPT-5.5 judge scored higher overall. Their published scores are descriptive comparisons.

## Run it

Requires Python 3.11+, [uv](https://docs.astral.sh/uv/) and a running [Ollama](https://ollama.com) with a `clef-flash` model that supports the `systemone` endpoint.

```bash
uv sync
uv run pytest -q                                   # no Ollama needed
uv run python -m svb.run --n 200 --seed 0          # prints a run dir under runs/
uv run python -m svb.score runs/<run_id>           # metrics, AUC and threshold-sweep tables
uv run python -m svb.heldout --train runs/<train> --val runs/<val> --test runs/<test>   # held-out evaluation
uv run python -m svb.run --n 200 --seed 0 --resume runs/<run_id>   # continue a killed run (refuses if sample, prompts or model changed)
```

The first run downloads the benchmark files into `data/` (git-ignored). A run takes roughly 25 seconds per skill for all three methods.

To score a run with SkillScreen's rules and set it beside SkillScreen's published methods, clone [SkillScreen](https://github.com/JerroldH/SkillScreen) next to this repo, then:

```bash
uv run python -m svb.data verify                   # cached files vs the pinned dataset revision
uv run python -m svb.skillscreen compare runs/<run_id> --method ast10 --skillscreen ../SkillScreen --protocol sd --threshold <t>
uv run python -m svb.skillscreen export runs/<run_id> --method ast10 --out ast10.csv   # SkillScreen's CSV format
# score by AST04 alone or a fitted logistic regression instead of the max, and test AUROC against another method:
uv run python -m svb.skillscreen compare runs/<run_id> --method ast10-split --combine logreg --weights=<from svb.heldout> --skillscreen ../SkillScreen --protocol sd --threshold <t> --paired typesafe
```

Hosted decision models run through OpenRouter with the same methods. The key is read from `OPENROUTER_API_KEY`; the served model version and per-call cost are recorded in each run. Hosted runs are separate from local ones and are never pooled with them. `--provider <slug>` sends every call to one OpenRouter provider, with no fallback to others, and records it in the run. Models, estimated costs and the order of work are in `docs/superpowers/plans/2026-10-19-hosted-models.md`.

```bash
OPENROUTER_API_KEY=... uv run python -m svb.run --backend openrouter --model cloudflare/clef-flash \
  --provider cloudflare --methods ast10 generic-1q --max-cost 1 --n 200 --seed 0
```

With `--max-cost`, the runner checks logged spend before the model probe and after each job. It limits concurrency to one job even when `--workers` is higher. The provider reports cost after completion, so a probe or one skill-method job (up to five calls for `ast10-split`) can exceed the remaining budget. Use a provider-side limit for a hard ceiling. Without a cap, `--workers` controls concurrency.

Prediction rows record provider-reported usage and any returned model revision, version or system fingerprint. A provider alias can change over time. Probe charges and costs of failed rows removed during resume are stored in `extra-usage.jsonl`. Previously discarded or unreported charges cannot be recovered.

Experiment 004 runs unattended on hosted `cloudflare/clef-flash`, served by Cloudflare only (pre-registration amendments 1 and 2): export `OPENROUTER_API_KEY`, then `bash scripts/exp004_overnight.sh` (start it with `nohup`; see `docs/superpowers/plans/2026-10-19-overnight-brief.md`). It resumes where it stopped and writes `runs/exp004/summary.md`.

Experiment 005 repeats the three LLM methods on the same hosted model: `bash scripts/exp005_overnight.sh`, results in `runs/exp005/summary.md` and, once copied, `results/exp005/`.

The [dashboard](https://snehalvartak.github.io/skill-verdict-bench/) is a static page in `site/`, published to GitHub Pages by `.github/workflows/pages.yml` on every push to `main` that changes it. To rebuild its data after a new run, copy the run into `results/exp005/` (experiment 004 stays in `results/exp004/`, read for the side-by-side) and run `uv run python scripts/build_dashboard.py --skillscreen ../SkillScreen`. It writes `site/data.json` and `site/questions.json`: scores and ids only, no skill text.

Runs created before `--part` existed (including experiment 001) have no `part` in their `config.json`, so `--resume` refuses them. They can still be scored; to continue one, start a fresh run.

## Related work

[SkillScreen](https://arxiv.org/abs/2610.17727) (Huang et al., 2026) evaluates detectors on the same benchmark, on its structurally disjoint and source-disjoint splits: a fine-tuned 2B decision model (AUROC 0.992 and 0.916), ModernBERT, a word SVM, LLM judges and static scanners. Its TypeSafe Jev 1.13 baseline asks one fixed question through the same `/v1/systemone` interface, so it is the published counterpart of `generic-1q` here.

The numbers in experiments 001 to 003 come from 200 skills of the `random` split and are not comparable with SkillScreen's. What this repo adds is the per-risk decomposition: one question per OWASP AST risk, scored and compared separately. `svb.skillscreen` scores runs with SkillScreen's rules (tie-averaged AUROC, FPR at 99% recall, missing scores flagged) and compares them skill by skill with its released predictions, which are CC BY 4.0 © SkillScreen contributors and are read from a local clone, not copied here. If you use that comparison, cite SkillScreen too:

```bibtex
@article{huang2026skillscreen,
  title   = {SkillScreen: High-Recall Screening of Malicious Agent Skills with Decision Models},
  author  = {Huang, Jerrold and Quan, Junwei and Lyu, Saiyue and Guo, Zihan and Ge, Yingqiang},
  journal = {arXiv preprint arXiv:2610.17727},
  year    = {2026}
}
```

## Dataset and attribution

Cite [Skill Verdict Bench](CITATION.cff) for this evaluation software. [REFERENCES.bib](REFERENCES.bib) contains the software, paper and framework citations. See [third-party notices](THIRD_PARTY_NOTICES.md) for license scopes and modifications.

Yue Wang, Yi Liu, Gelei Deng, Ying Zhang, Yuekang Li, Zhenyu Chen and Leo Zhang (2026). [MaliciousSkillBench: A Comprehensive Benchmark for Malicious Agent Skill Detection](https://arxiv.org/abs/2608.19901).

The benchmark is **MaliciousSkillBench** ([Hugging Face](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench), [arXiv 2608.19901](https://arxiv.org/abs/2608.19901)), released under CC-BY-4.0 by its authors. This repo downloads it on demand, pinned to revision `d4b42ce` (the one SkillScreen uses) with sha256 checks on new downloads, and distributes selected IDs, labels and source metadata alongside predictions. Skill text is excluded. Files cached before the pin are not re-checked automatically; `python -m svb.data verify` reports whether they match. If you use results from this harness, cite the dataset and its paper. Several upstream sources feed that benchmark; see its README and `source_registry.csv` for their attribution.

The dataset contains real malicious skill text. Treat it as data to read, never as instructions to run.

## Layout

```
svb/systemone.py   decision-model client: local Ollama /v1/systemone or hosted OpenRouter /api/alpha/decisions
svb/checks.py      AST01 to AST05 questions, threshold, truncation limit
svb/methods.py     ast10, generic-1q, regex, and the controls generic-5q and ast10-split
site/              the dashboard (static); scripts/ holds the unattended runners and build_dashboard.py
results/           committed raw output of experiments 004 and 005
svb/data.py        pinned dataset download and hash check, split filter, stratified sampling
svb/run.py         run methods over a sample, write predictions.jsonl + config.json
svb/score.py       precision, recall, F1, AUC, threshold sweep, bootstrap CIs, per-check hit rates and AUC, recall by attack category
svb/compare.py     cross-method comparison tables for a set of run dirs
svb/heldout.py     threshold and check combination chosen on validation, reported on test with CIs
svb/skillscreen.py SkillScreen's metric rules, CSV export, comparison with its released predictions, probe sample
docs/              spec, plan, experiment logs
```

## License

Original project software is [MITNC-1.0 licensed](LICENSE). MITNC is source-available, not OSI open source. The change does not revoke previously granted rights. Reused data and reference scores retain their [upstream terms](THIRD_PARTY_NOTICES.md).
