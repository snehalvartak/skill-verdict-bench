---
title: Skill Verdict Bench
emoji: 📊
colorFrom: green
colorTo: blue
sdk: static
app_file: index.html
short_description: Clef Flash decision model · One question versus five
thumbnail: https://huggingface.co/spaces/snehal-vartak/skill-verdict-bench/resolve/main/cover.webp
tags:
- decision-models
- agent-security
- model-evaluation
- benchmark
- classification
datasets:
- ProtectSkills/MaliciousSkillBench
- snehal-vartak/skill-verdict-bench-predictions
---
# Skill Verdict Bench

I tested Cloudflare’s Clef Flash decision model on a security review task. Would five focused questions catch more malicious agent skills than one broad question?

On the structurally disjoint test set, the five-question classifier caught **60 in 100** malicious skills versus **37 in 100** for one question. False alarms rose from **3.8% to 6.7%** of benign skills. Both methods used cutoffs selected on validation data. The advantage was smaller on the source-disjoint test set.

**Try the [alert simulator](https://snehal-vartak-skill-verdict-bench.static.hf.space/results.html?p=msd#prevalence)** at 1% malicious skills. How many false alarms would your team review for each real threat? Switch test sets to see how the answer changes. The dashboard uses stored predictions in your browser without API keys or live model calls.

## Explore the research

- [Read the experiment walkthrough](https://snehal-vartak-skill-verdict-bench.static.hf.space/article.html) by Snehal Vartak.
- [Download predictions](https://huggingface.co/datasets/snehal-vartak/skill-verdict-bench-predictions) or [download the reproduction notebook](https://huggingface.co/datasets/snehal-vartak/skill-verdict-bench-predictions/resolve/main/reproduce.ipynb?download=true).
- [Inspect the code and experiment logs](https://github.com/snehalvartak/skill-verdict-bench).

The project code is MIT licensed. The external comparison scores come from [SkillScreen](https://github.com/JerroldH/SkillScreen#license).

[Third-party notices](./THIRD_PARTY_NOTICES.md) · [BibTeX](./REFERENCES.bib)

## References and attribution

Yue Wang, Yi Liu, Gelei Deng, Ying Zhang, Yuekang Li, Zhenyu Chen and Leo Zhang (2026). [MaliciousSkillBench: A Comprehensive Benchmark for Malicious Agent Skill Detection](https://arxiv.org/abs/2608.19901).

Jerrold Huang, Junwei Quan, Saiyue Lyu, Zihan Guo and Yingqiang Ge (2026). [SkillScreen: High-Recall Screening of Malicious Agent Skills with Decision Models](https://arxiv.org/abs/2610.17727).

Skill Verdict Bench adapted benchmark IDs, labels and source metadata from [ProtectSkills/MaliciousSkillBench](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/tree/d4b42ce5766a6e0359c987cf59c1007cb3795a90) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [source registry](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/blob/d4b42ce5766a6e0359c987cf59c1007cb3795a90/source_registry.csv) for the contributing collections. The study follows SkillScreen’s evaluation protocols. The dashboard includes the SkillScreen authors’ published comparison scores, matched by ID, rounded and summarized under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) inspired the five checks. Snehal Vartak conducted the independent Clef Flash comparisons for Skill Verdict Bench using Cloudflare through OpenRouter.
