import argparse, json, math, os, pathlib, time
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
from svb import systemone
from svb.checks import MAX_CHARS, THRESHOLD, prompt_hashes
from svb.data import load, sample
from svb.methods import METHODS
from svb.score import current_name
from svb.systemone import model_digest

def _read_done(pred):
    """Return {(benchmark_id, method)} already scored; drop torn and unparseable lines."""
    done, good = set(), []
    for line in pred.read_text().splitlines():
        try:
            r = json.loads(line)
        except ValueError:
            break  # ponytail: only the last line can be torn by a kill; stop at the first bad one
        if r["flag"] is None:
            _extra_usage(pred.parent, "retry", r.get("usage"))
            continue  # unparseable rows are retried, not kept
        good.append(line)
        done.add((r["benchmark_id"], current_name(r["method"])))
    tmp = pred.with_name(pred.name + ".tmp")
    tmp.write_text("".join(l + "\n" for l in good))
    os.replace(tmp, pred)  # atomic: a kill mid-rewrite never loses the original
    return done

MAX_FAILED_IN_A_ROW = 10  # ponytail: a dead model fails every call; a few flaky ones never reach 10 in a row
DEFAULT_METHODS = ["ast10", "generic-1q", "regex"]  # controls (ast10-split, generic-5q) are opt-in via --methods

def _check_resume(saved, cfg):
    """Refuse to append to a run made with a different sample, prompts, model or settings."""
    # ponytail: methods may differ; a resume can add or skip methods without mixing runs
    keys = list(cfg) + [k for k in ("provider",) if k in saved and k not in cfg]  # a pinned run stays pinned
    bad = [k for k in keys if k != "methods" and saved.get(k) != cfg.get(k)]
    if bad:
        raise ValueError(f"resume config differs from the saved run in: {', '.join(bad)}")

def _read_ids(path):
    ids = [l.strip() for l in pathlib.Path(path).read_text().splitlines() if l.strip()]
    if not ids:
        raise ValueError(f"{path} lists no skill ids")
    return ids

def _extra_usage(out, reason, usage):
    """Keep charges that won't appear in the final predictions."""
    if usage:
        with (out / "extra-usage.jsonl").open("a") as f:
            print(json.dumps({"reason": reason, "usage": usage}), file=f)


def _spent(out):
    costs = []
    for name in ("predictions.jsonl", "extra-usage.jsonl"):
        path = out / name
        if not path.exists():
            continue
        for line in path.read_text().splitlines():
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                if name == "predictions.jsonl":
                    break  # same torn tail as _read_done
                raise
            costs.append((row.get("usage") or {}).get("cost", 0.0))
    return math.fsum(costs)


def _check_budget(spent, limit):
    if limit is None:
        return
    if not math.isfinite(limit) or limit < 0:
        raise ValueError("--max-cost must be finite and nonnegative")
    if spent >= limit:
        raise RuntimeError(f"hosted spend ${spent:.4f} reached --max-cost ${limit}; raise it and --resume")


def _score(m, text):
    v = METHODS[m](text)
    return v, systemone.take_usage()

def run(n=200, split="random", part="test", seed=0, methods=None, out_root="runs", df=None, resume=None, exclude=(),
        ids=None, out=None, backend="ollama", model=None, state_format="string", provider=None, workers=1, max_cost=None):
    """`ids`: file of benchmark ids to restrict the part to (every id must be in it). `out`: run dir to create.
    `backend`/`model`: ollama (local clef-flash) or openrouter with a hosted decision model id.
    `provider`: OpenRouter provider every hosted call must go to (no fallbacks); recorded, so resume cannot mix providers.
    `workers`: concurrent skills (useful for hosted models). `max_cost`: stop once logged hosted spend reaches it."""
    # Check before even the hosted version probe. Costs arrive after a
    # response, so allow only one skill/method job in flight under a cap.
    _check_budget(_spent(pathlib.Path(resume)) if resume and max_cost is not None else 0, max_cost)
    if max_cost is not None:
        workers = 1
    methods = methods or DEFAULT_METHODS
    systemone.configure(backend, model, state_format, provider)
    df = load(split, part) if df is None else df
    if ids:
        want = _read_ids(ids)
        missing = sorted(set(want) - set(df.benchmark_id))
        if missing:
            raise ValueError(f"{len(missing)} ids in {ids} are not in {split}/{part}, e.g. {missing[0]}")
        df = df[df.benchmark_id.isin(want)]
    skip = {i for d in exclude for i in json.loads((pathlib.Path(d) / "config.json").read_text())["sample_ids"]}
    df = sample(df[~df.benchmark_id.isin(skip)], n, seed)
    systemone.take_usage()  # isolate the version probe
    cfg = {"model": "clef-flash", "model_digest": model_digest(), "prompt_hashes": prompt_hashes(),
           "threshold": THRESHOLD, "seed": seed, "split": split, "part": part, "n": n, "max_chars": MAX_CHARS,
           "methods": methods, "sample_ids": list(df.benchmark_id)}
    if ids:
        cfg["ids_file"] = pathlib.Path(ids).name  # only when used, so older configs still pass the resume check
    if backend != "ollama":  # local runs keep their old config keys, so they still resume
        cfg.update(model=model, backend=backend, state_format=state_format)
    if provider:  # only when pinned, so unpinned hosted runs still resume
        cfg["provider"] = provider
    if resume:
        out = pathlib.Path(resume)
        _extra_usage(out, "probe", systemone.take_usage())
        _check_resume(json.loads((out / "config.json").read_text()), cfg)
        done = _read_done(out / "predictions.jsonl")
    else:
        out = pathlib.Path(out) if out else pathlib.Path(out_root) / time.strftime("%Y%m%d-%H%M%S")
        out.mkdir(parents=True)  # an existing dir is refused: resume it instead
        (out / "config.json").write_text(json.dumps(cfg, indent=2))
        _extra_usage(out, "probe", systemone.take_usage())
        (out / "predictions.jsonl").touch()
        done = set()
    todo = [(r, m) for _, r in df.iterrows() for m in methods if (r.benchmark_id, m) not in done]
    failed, spent = 0, _spent(out)
    _check_budget(spent, max_cost)
    with open(out / "predictions.jsonl", "a") as f, ThreadPoolExecutor(max(1, workers)) as pool:
        # ponytail: at most `workers` jobs in flight; rows are written as they finish, and resume keys on (id, method)
        jobs, live = iter(todo), {}
        def refill():
            while len(live) < max(1, workers):
                r, m = next(jobs, (None, None))
                if r is None:
                    return
                live[pool.submit(_score, m, r.text)] = (r, m)
        refill()
        while live:
            finished, _ = wait(live, return_when=FIRST_COMPLETED)
            for fut in finished:
                r, m = live.pop(fut)
                v, usage = fut.result()
                failed = failed + 1 if v["scores"] and all(x is None for x in v["scores"].values()) else 0
                row = {"benchmark_id": r.benchmark_id, "label": int(r.label), "method": m,
                       **v, "attack_categories": [str(c) for c in r.attack_categories]}
                if usage is not None:
                    row["usage"] = usage
                    spent += usage["cost"]
                f.write(json.dumps(row) + "\n")
                f.flush()
                if failed >= MAX_FAILED_IN_A_ROW:
                    for x in live:
                        x.cancel()
                    raise RuntimeError(f"{failed} model calls failed in a row; fix the model, then --resume {out}")
                _check_budget(spent, max_cost)
            refill()
    return out

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--n", type=int, default=200)
    p.add_argument("--split", default="random")
    p.add_argument("--part", default="test", choices=["train", "validation", "test"])
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--methods", nargs="*")
    p.add_argument("--resume", help="run dir to continue (same --n/--seed/--split)")
    p.add_argument("--exclude", nargs="*", default=[], help="run dirs whose skills are left out of the sample")
    p.add_argument("--ids", help="file of benchmark ids, one per line; the part is restricted to them")
    p.add_argument("--out", help="run dir to create (default runs/<timestamp>); continue it later with --resume")
    p.add_argument("--backend", default="ollama", choices=["ollama", "openrouter"])
    p.add_argument("--model", help="hosted decision model id for --backend openrouter, e.g. cloudflare/clef-flash")
    p.add_argument("--state-format", default="string", choices=["string", "object"],
                   help="send the skill as the state string, or as {\"skill_md\": ...} if the backend needs an object")
    p.add_argument("--provider", help="OpenRouter provider slug that serves every call, no fallbacks (e.g. cloudflare)")
    p.add_argument("--workers", type=int, default=1, help="skills scored at once (keep 1 for local Ollama)")
    p.add_argument("--max-cost", type=float, help="stop at this logged dollar amount (serial execution, may exceed by one job)")
    a = p.parse_args()
    print(run(a.n, a.split, a.part, a.seed, a.methods, resume=a.resume, exclude=a.exclude, ids=a.ids, out=a.out,
              backend=a.backend, model=a.model, state_format=a.state_format, provider=a.provider, workers=a.workers, max_cost=a.max_cost))
