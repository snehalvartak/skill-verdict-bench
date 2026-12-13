---
pretty_name: Skill Verdict Bench – Clef Flash predictions
license: cc-by-4.0
size_categories:
- 1K<n<10K
tags:
- evaluation
- decision-models
- agent-security
configs:
- config_name: default
  data_files:
  - split: test
    path: predictions.csv
---

# Can a decision model spot a malicious skill?

[Interactive dashboard](https://snehalvartak.github.io/skill-verdict-bench/results.html) · [Interactive Space](https://huggingface.co/spaces/snehal-vartak/skill-verdict-bench) · [Reproduction notebook](./reproduce.ipynb) · [Experiment 005](https://github.com/snehalvartak/skill-verdict-bench/blob/cee9bef12079a234b2a9d832bdbf2ec9539114af/docs/experiments/005-full-method-set.md)

These are saved predictions from **Clef Flash**, a decision model served by Cloudflare through OpenRouter. Each row represents one skill in one evaluation protocol. No skill instructions, executable files or credentials are included.

```python
from datasets import load_dataset
rows = load_dataset("snehal-vartak/skill-verdict-bench-predictions", split="test")
sd = rows.filter(lambda row: row["protocol"] == "sd")
```

## Reading the 3,331 rows

| Column | Meaning |
|---|---|
| protocol | sd holds out sources (1,384 rows). msd adds structural separation (1,947 rows). Analyze separately because IDs can overlap. |
| benchmark_id | Original identifier. Use with protocol as the composite key. |
| source | Source collection in the benchmark. |
| label | Benchmark label, 1 malicious and 0 benign. |
| generic | One broad question. |
| AST01 through AST05 | Five individual risk scores, one call per question. |
| max | Highest of five complete separate scores. |
| logreg | Logistic regression fitted to the five scores on 300 training skills per protocol. |
| ast10 | Maximum of the same five checks in one batched call. |

Higher scores indicate greater concern. Blank cells mean unavailable scores. Never replace them with zero. The notebook restricts paired comparisons to rows with both scores. These rounded scores come from the [dashboard snapshot](https://github.com/snehalvartak/skill-verdict-bench/blob/cee9bef12079a234b2a9d832bdbf2ec9539114af/site/data.json). The export flattens the rows and excludes external models and earlier runs.

## Intended use and limitations

Use for evaluation research. The model saw only SKILL.md, so it could miss evidence in linked files. The SkillHarm exclusion was exploratory. Scores can reflect source mix, and the hosted model version was unpinned. Avoid treating scores as calibrated deployment probabilities or using these test rows to tune cutoffs.

The CSV contains Skill Verdict Bench predictions only. Please credit Snehal Vartak and the upstream researchers when reusing it.

[Third-party notices](./THIRD_PARTY_NOTICES.md) · [BibTeX](./REFERENCES.bib)

## References and attribution

Yue Wang, Yi Liu, Gelei Deng, Ying Zhang, Yuekang Li, Zhenyu Chen and Leo Zhang (2026). [MaliciousSkillBench: A Comprehensive Benchmark for Malicious Agent Skill Detection](https://arxiv.org/abs/2608.19901).

Jerrold Huang, Junwei Quan, Saiyue Lyu, Zihan Guo and Yingqiang Ge (2026). [SkillScreen: High-Recall Screening of Malicious Agent Skills with Decision Models](https://arxiv.org/abs/2610.17727).

Skill Verdict Bench adapted benchmark IDs, labels and source metadata from [ProtectSkills/MaliciousSkillBench](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/tree/d4b42ce5766a6e0359c987cf59c1007cb3795a90) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [source registry](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/blob/d4b42ce5766a6e0359c987cf59c1007cb3795a90/source_registry.csv) for the contributing collections. The study follows SkillScreen’s evaluation protocols. The dashboard includes the SkillScreen authors’ published comparison scores, matched by ID, rounded and summarized under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) inspired the five checks. Snehal Vartak conducted the independent Clef Flash comparisons for Skill Verdict Bench using Cloudflare through OpenRouter.
