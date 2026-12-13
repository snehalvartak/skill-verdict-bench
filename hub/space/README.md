---
title: Skill Verdict Bench
emoji: 📊
colorFrom: green
colorTo: blue
sdk: static
app_file: index.html
short_description: Clef Flash decision model · One question versus five
datasets:
- snehal-vartak/skill-verdict-bench-predictions
---
# Skill Verdict Bench

Can the Clef Flash decision model detect malicious agent skills? Switch between test sets on the overview, then open Experiment results to compare thresholds, inspect errors and download scores. All calculations use stored predictions in your browser. No model calls or API keys are required.

[Read the article](./article.md) · [Predictions and notebook](https://huggingface.co/datasets/snehal-vartak/skill-verdict-bench-predictions) · [Source and experiment logs](https://github.com/snehalvartak/skill-verdict-bench)

The project code is MIT licensed. The external comparison scores come from [SkillScreen](https://github.com/JerroldH/SkillScreen#license).

[Third-party notices](./THIRD_PARTY_NOTICES.md) · [BibTeX](./REFERENCES.bib)

## References and attribution

Yue Wang, Yi Liu, Gelei Deng, Ying Zhang, Yuekang Li, Zhenyu Chen and Leo Zhang (2026). [MaliciousSkillBench: A Comprehensive Benchmark for Malicious Agent Skill Detection](https://arxiv.org/abs/2608.19901).

Jerrold Huang, Junwei Quan, Saiyue Lyu, Zihan Guo and Yingqiang Ge (2026). [SkillScreen: High-Recall Screening of Malicious Agent Skills with Decision Models](https://arxiv.org/abs/2610.17727).

Skill Verdict Bench adapted benchmark IDs, labels and source metadata from [ProtectSkills/MaliciousSkillBench](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/tree/d4b42ce5766a6e0359c987cf59c1007cb3795a90) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [source registry](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/blob/d4b42ce5766a6e0359c987cf59c1007cb3795a90/source_registry.csv) for the contributing collections. The study follows SkillScreen’s evaluation protocols. The dashboard includes the SkillScreen authors’ published comparison scores, matched by ID, rounded and summarized under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) inspired the five checks. Snehal Vartak conducted the independent Clef Flash comparisons for Skill Verdict Bench using Cloudflare through OpenRouter.
