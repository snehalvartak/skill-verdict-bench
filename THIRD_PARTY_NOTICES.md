# Research credits and third-party materials

Snehal Vartak developed Skill Verdict Bench to test how question design, score aggregation, thresholds and dataset composition affect a decision model’s verdicts. The [MITNC-1.0 license](LICENSE) covers current releases of this project's original software; previously granted MIT rights remain unchanged. The following terms apply to the reused materials.

## Benchmark and source collections

Yue Wang, Yi Liu, Gelei Deng, Ying Zhang, Yuekang Li, Zhenyu Chen and Leo Zhang (2026). [MaliciousSkillBench: A Comprehensive Benchmark for Malicious Agent Skill Detection](https://arxiv.org/abs/2608.19901).

[ProtectSkills/MaliciousSkillBench, revision d4b42ce](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/tree/d4b42ce5766a6e0359c987cf59c1007cb3795a90) supplies benchmark IDs, labels, source metadata, taxonomy and split manifests. Skill Verdict Bench joins selected records to its predictions by ID, shortens field names in the dashboard and aggregates label counts and evaluation metrics. The benchmark authors license their metadata, annotations, mappings, split manifests and database organization under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) unless otherwise noted.

The [original source registry](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/blob/d4b42ce5766a6e0359c987cf59c1007cb3795a90/source_registry.csv) identifies contributing collections, papers and projects. Individual skill artifacts retain their upstream terms. The dashboard and prediction export exclude skill text and packages.

## Evaluation protocols and comparison scores

Jerrold Huang, Junwei Quan, Saiyue Lyu, Zihan Guo and Yingqiang Ge (2026). [SkillScreen: High-Recall Screening of Malicious Agent Skills with Decision Models](https://arxiv.org/abs/2610.17727).

Skill Verdict Bench follows [SkillScreen](https://github.com/JerroldH/SkillScreen) for evaluation cohorts and metric conventions. The dashboard uses the SkillScreen contributors’ [published predictions](https://github.com/JerroldH/SkillScreen/tree/main/data/predictions) for the fine-tuned SkillScreen model, GPT-5.5 judge and TypeSafe comparison. The dashboard matches scores by benchmark ID, rounds values for display and export, and computes comparison metrics and charts. Skill Verdict Bench did not run those three evaluations. The standalone Hugging Face predictions CSV excludes those external scores.

SkillScreen's project-authored predictions, reference results, documentation and citation metadata use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its code, configuration and code examples use [Apache 2.0](https://github.com/JerroldH/SkillScreen/blob/main/LICENSE). See the [upstream license overview](https://github.com/JerroldH/SkillScreen#license) and [third-party notices](https://github.com/JerroldH/SkillScreen/blob/main/THIRD_PARTY_NOTICES.md).

## Framework and inference

The [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) informed the five questions about AST01–AST05. The hosted experiment used the Cloudflare Clef Flash decision model (`cloudflare/clef-flash`) through OpenRouter. The model version was unpinned. This is an independent study. No endorsement is implied.
