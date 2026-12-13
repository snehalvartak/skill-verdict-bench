# Can a decision model spot a malicious skill? Testing Clef Flash with one question versus five

**By Snehal Vartak**

I tested Clef Flash, a decision model that returns scores for predefined answers. Given the same agent skill, would it do better at judging malicious intent directly or answering five narrower security questions? I compared the single score with a learned combination of the five. The findings apply to this model and these tests.

The five-question approach ranked harmful skills higher than the single question did on two benchmark tests. The gains looked remarkably similar. Then I removed one source of examples from each test.

**On one test, the advantage fell from 0.139 to 0.008 AUROC. On the other, it barely moved.**

[Try the Hugging Face Space](https://huggingface.co/spaces/snehal-vartak/skill-verdict-bench) · [Download the predictions](https://huggingface.co/datasets/snehal-vartak/skill-verdict-bench-predictions) · [Open the notebook](https://huggingface.co/datasets/snehal-vartak/skill-verdict-bench-predictions/blob/main/reproduce.ipynb)

[Explore the interactive results](https://snehalvartak.github.io/skill-verdict-bench/results.html#skillharm) · [Read the experiment log](https://github.com/snehalvartak/skill-verdict-bench/blob/cee9bef12079a234b2a9d832bdbf2ec9539114af/docs/experiments/005-full-method-set.md)

## What could the model see?

An agent skill can include a file called `SKILL.md` that tells the agent how to perform a task. It can also refer to scripts. Imagine a skill whose instructions tell the agent to run a setup file. If the benchmark gives the model only the instructions, how much can the model infer about what the script does?

That distinction mattered for SkillHarm. Many examples referred to a setup file that the evaluated text didn't include. On one test, SkillHarm accounted for **728 of 839 malicious skills**.

## What the five questions changed

I started with [MaliciousSkillBench on Hugging Face](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench). In an [early control experiment](https://github.com/snehalvartak/skill-verdict-bench/blob/main/docs/experiments/002-controls.md), I compared five questions inspired by the [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) with five paraphrases of the generic question. Both methods used the highest score. The targeted questions gained 0.12 AUROC on that sample.

For the final experiment I used [SkillScreen’s evaluation splits](https://github.com/JerroldH/SkillScreen) and ran `cloudflare/clef-flash` through OpenRouter. The model read only the skill instructions. I made one call per targeted question, then trained a logistic regression on 300 skills to combine the five scores. The generic method used one call. That means the final comparison measures the whole approach, including extra calls and a learned combination. You can inspect the [exact questions](https://snehalvartak.github.io/skill-verdict-bench/questions.json).

## Two ways to test unfamiliar skills

The source-disjoint test holds out sources. The structurally disjoint test also separates examples by structure. AUROC measures how often a randomly chosen malicious skill outranks a benign one, giving half credit for ties. A score of 0.5 means chance ranking.

| Test set | One question | Five questions | Paired gain | Gain without SkillHarm |
|---|---:|---:|---:|---:|
| Source-disjoint (1,384 skills) | 0.518 | 0.658 | +0.139 | +0.008 |
| Structurally disjoint (1,947 skills) | 0.703 | 0.831 | +0.128 | +0.121 |

The full-test gains use paired scores before rounding. The last column follows the dashboard and uses each method’s available scores. **I chose to remove SkillHarm after seeing the results.** This was an exploratory check.

On the first test, removing SkillHarm left just 111 malicious skills. Both methods then ranked skills well, at 0.961 and 0.970 AUROC. The 95% paired bootstrap interval for the gain ran from −0.009 to +0.027, which includes zero. On the second test the interval ran from +0.097 to +0.143. Resampling individual skills cannot show how much results would vary across entirely new sources.

## Check the result in a Python notebook

This snippet reads a snapshot of the dashboard data with Python’s standard library. It prints the paired AUROC gain for each test, first with all sources and then without SkillHarm. On the structurally disjoint test without SkillHarm, the code uses the 1,851 skills both methods scored out of 1,855 remaining. That gives +0.120 compared with +0.121 in the dashboard. The other three gains match to three decimals.

```python
import json
from urllib.request import urlopen

url = (
    "https://raw.githubusercontent.com/snehalvartak/skill-verdict-bench/"
    "cee9bef12079a234b2a9d832bdbf2ec9539114af/site/data.json"
)
with urlopen(url, timeout=30) as response:
    protocols = json.load(response)["protocols"]

def auc(rows, method):
    pos = [r["s"][method] for r in rows if r["y"]]
    neg = [r["s"][method] for r in rows if not r["y"]]
    wins = sum((x > y) + 0.5 * (x == y) for x in pos for y in neg)
    return wins / (len(pos) * len(neg))

for name, test in protocols.items():
    paired = [r for r in test["skills"]
              if all(r["s"][k] is not None for k in ("logreg", "generic"))]
    for rows in (paired, [r for r in paired if r["src"] != "SkillHarm"]):
        gain = auc(rows, "logreg") - auc(rows, "generic")
        print(name, len(rows), f"{gain:+.3f}")
```

## What would a reviewer actually catch?

I chose each method’s cutoff on 400 separate validation skills, targeting at most 5% false positives. On the structurally disjoint test, five questions caught about **60 of every 100 harmful skills**, compared with **37** for one question. The cost was more false alarms, flagging 6.7% of benign skills compared with 3.8%. On the source-disjoint test, the five-question approach caught only 17 in 100.

I'd use those numbers to plan a human review queue cautiously. A different mix of skills can change both the number of alerts and how many of them are useful. The hosted model also lacked a pinned version, so future runs may differ.

[Try another cutoff in the dashboard](https://snehalvartak.github.io/skill-verdict-bench/results.html?p=msd#results) or [inspect the raw predictions](https://github.com/snehalvartak/skill-verdict-bench/tree/main/results/exp005).

If you maintain an agent benchmark, how do you label a skill when the evidence for its label lives in a file the model never receives? I'd especially like to hear how you handle those examples when reporting text-only results.


## References and attribution

Yue Wang, Yi Liu, Gelei Deng, Ying Zhang, Yuekang Li, Zhenyu Chen and Leo Zhang (2026). [MaliciousSkillBench: A Comprehensive Benchmark for Malicious Agent Skill Detection](https://arxiv.org/abs/2608.19901).

Jerrold Huang, Junwei Quan, Saiyue Lyu, Zihan Guo and Yingqiang Ge (2026). [SkillScreen: High-Recall Screening of Malicious Agent Skills with Decision Models](https://arxiv.org/abs/2610.17727).

I adapted benchmark IDs, labels and source metadata from [ProtectSkills/MaliciousSkillBench](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/tree/d4b42ce5766a6e0359c987cf59c1007cb3795a90) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [source registry](https://huggingface.co/datasets/ProtectSkills/MaliciousSkillBench/blob/d4b42ce5766a6e0359c987cf59c1007cb3795a90/source_registry.csv) for the contributing collections. I followed SkillScreen’s evaluation protocols. For the dashboard, I matched the SkillScreen authors’ published comparison scores by ID, rounded them and summarized them under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The [OWASP Agentic Skills Top 10](https://owasp.github.io/www-project-agentic-skills-top-10/) inspired the five checks. I ran the hosted Clef Flash comparisons through OpenRouter with Cloudflare as the provider.
