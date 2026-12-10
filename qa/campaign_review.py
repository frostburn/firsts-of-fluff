"""Reproducible, real-keyboard campaign runs against an arbitrary game checkout."""

import argparse
import contextlib
import functools
import hashlib
import json
import os
import threading
from collections import Counter
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

QA = Path(__file__).parent
STYLES = ("jabber", "boxer", "wrestler", "outfighter")
DIAGNOSTIC_STYLES = ("stationary", "counter", "frontliner", "guardian")


class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextlib.contextmanager
def serve(root):
    handler = functools.partial(QuietServer, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def decide(s, style):
    p, foes = s["player"], s["enemies"]
    if style == "stationary":
        if foes:
            return {"j"}
        style = "jabber"
    if s["holding"]:
        return {"j"}
    if p["hp"] < 60 and p["thread"] and not s["carry"]:
        return {"r"}
    objectives = [
        o
        for o in s["props"]
        if o["type"] == "cage" or (o["type"] == "press" and s["revolt"])
    ]
    targets = foes or objectives
    if style == "guardian":
        if s["stage"] == 2:
            targets = [enemy for enemy in foes if enemy["type"] == "clown"] or targets
        style = "jabber"
    if style == "frontliner":
        targets = [enemy for enemy in foes if enemy["x"] > p["x"] + 30] or targets
        style = "jabber"
    if not targets:
        return {"d"}
    target = min(
        targets, key=lambda o: abs(o["x"] - p["x"]) + 0.9 * abs(o["y"] - p["y"])
    )
    dx, dy = target["x"] - p["x"], target["y"] - p["y"]
    distance = abs(dx)
    wanted = set()
    if abs(dy) > 12:
        wanted.add("s" if dy > 0 else "w")
    stand = {
        "jabber": 83,
        "boxer": 83,
        "wrestler": 65,
        "outfighter": 111,
        "counter": 76,
    }[style]
    if distance > stand or (distance > 10 and dx * p["face"] < 0):
        wanted.add("d" if dx > 0 else "a")
    if style == "counter" and foes and distance < 155 and abs(dy) < 41:
        if target["exposed"] > 0 and distance < 115:
            return wanted | {"j"}
        if target["wind"] > 0:
            if target["wind"] < 0.18 and p["cd"] < 0.04:
                return {"a" if dx < 0 else "d", "Space"}
            return wanted
        if target["max"] >= 90 and target["cd"] < 0.25 and not target["stunned"]:
            return wanted
    if style == "outfighter" and foes:
        threat = next(
            (
                e
                for e in foes
                if 0 < e["wind"] < 0.32
                and abs(e["x"] - p["x"]) < 157
                and abs(e["y"] - p["y"]) < 42
            ),
            None,
        )
        if threat and p["cd"] < 0.09:
            return {"s" if p["y"] < 582 else "w", "Space"}
    if (
        distance
        < (
            {
                "jabber": 126,
                "boxer": 126,
                "wrestler": 117,
                "outfighter": 143,
                "counter": 126,
            }[style]
        )
        and abs(dy) < 45
    ):
        if (
            style == "wrestler"
            and foes
            and distance < 99
            and not target["air"]
            and (
                target["max"] < 90
                or target["hp"] < target["max"] * 0.54
                or target["stunned"]
            )
        ):
            wanted.add("l")
        elif style == "outfighter":
            wanted.add("k")
        elif style != "boxer" or p["cd"] < 0.13:
            wanted.add("j")
    return wanted


def summarize_encounters(encounters, events):
    for k, m in encounters.items():
        relevant = [e for e in events if f"{e['stage']}.{e['wave']}" == k]
        m["actions"] = dict(
            Counter(e["action"] for e in relevant if e["type"] == "action")
        )
        m["damage_received"] = sum(
            e["amount"]
            for e in relevant
            if e["type"] == "received" and e["who"] == "bear"
        )
        m["patch_damage"] = sum(
            e["amount"]
            for e in relevant
            if e["type"] == "received" and e["who"] == "patch"
        )
        clear_event = next(
            (e for e in reversed(relevant) if e["type"] == "clear"), None
        )
        if clear_event:
            m["cleared"] = True
            m["score_at_clear"] = clear_event["score"]
            m["techniques_at_clear"] = clear_event["techniques"]
            m["wounds_at_clear"] = clear_event["wounds"]
        m["windups"] = dict(
            Counter(e["foe"] for e in relevant if e["type"] == "windup")
        )
        m["swings"] = dict(Counter(e["foe"] for e in relevant if e["type"] == "swing"))
        m["slips"] = sum(e["type"] == "slip" for e in relevant)
        m["counters"] = sum(e["type"] == "counter" for e in relevant)
        m["throws"] = sum(e["type"] == "throw" for e in relevant)
        m["foes_defeated"] = dict(
            Counter(
                e["foe"] for e in relevant if e["type"] == "landed" and e["hp"] == 0
            )
        )
        m["broken"] = dict(
            Counter(e["prop"] for e in relevant if e["type"] == "broken")
        )


def start_campaign(browser, url, seed, start):
    ctx = browser.new_context(viewport={"width": 960, "height": 540})
    script = (QA / "observer.js").read_text()
    ctx.add_init_script(script + f"\ninstallClock({seed});")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console",
        lambda msg: (
            errors.append(msg.text) if msg.type in ("error", "warning") else None
        ),
    )
    page.on(
        "response",
        lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None,
    )
    page.goto(url)
    page.wait_for_function(
        "document.querySelector('#start') && !document.querySelector('#start').disabled",
        polling=20,
    )
    if start:
        # A normal persisted checkpoint starts optional isolated tests. Complete campaigns omit it.
        st, w = map(int, start.split("."))
        page.evaluate(
            "s => localStorage.setItem('fluff.v1.checkpoint', JSON.stringify(s))",
            {
                "stage": st - 1,
                "wave": w - 1,
                "score": 0,
                "cages": [530, 1320] if st == 4 and w == 3 else [],
            },
        )
        page.reload()
        page.wait_for_function("!document.querySelector('#start').disabled", polling=20)
    page.evaluate("installObserver()")
    page.locator("#start").click(force=True)
    return ctx, page, errors


def build_fingerprint(root):
    """Fingerprint exactly the served game files without including QA outputs."""
    digest = hashlib.sha256()
    paths = [root / "index.html", root / "style.css"]
    for folder in ("src", "assets"):
        paths.extend(path for path in (root / folder).rglob("*") if path.is_file())
    for path in sorted(paths):
        if path.is_file():
            digest.update(path.relative_to(root).as_posix().encode() + b"\0")
            digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def run(
    browser,
    url,
    out,
    style,
    seed,
    max_ticks,
    capture,
    start,
    end,
    fingerprint,
    require_best,
):
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors = start_campaign(browser, url, seed, start)
    held = set()
    events = []
    inputs = []
    story = []
    encounters = {}
    completed = False
    losses = 0
    carry = False
    freed = 0
    phases = set()
    last = None
    snapped = set()
    frame = 0
    failure = None
    for _ in range(max_ticks):
        s = page.evaluate("observeCampaign()")
        events.extend(s["events"])
        mode = s["mode"]
        if mode == "play":
            k = f"{s['stage']}.{s['wave']}"
            if k != last:
                if end and last == end:
                    completed = True
                    break
                print(f"{style} seed {seed} -> {k}", flush=True)
                last = k
            m = encounters.setdefault(
                k, {"steps": 0, "least_hp": 100, "end_hp": 100, "cleared": False}
            )
            m["steps"] += 1
            m["least_hp"] = min(m["least_hp"], s["player"]["hp"])
            m["end_hp"] = s["player"]["hp"]
            m["cleared"] |= not s["active"]
            carry |= bool(s["carry"])
            freed = max(freed, s["freed"])
            for e in s["enemies"]:
                if e["type"] in ("cotton", "bunny"):
                    phases.add((e["type"], e["phase"]))
            if (
                capture
                and k not in snapped
                and any(ev["type"] == "landed" for ev in s["events"])
            ):
                page.screenshot(
                    path=str(out / f"encounter-{k}.jpg"), type="jpeg", quality=78
                )
                snapped.add(k)
            wanted = decide(s, style)
        else:
            wanted = set()
        for key in sorted(held - wanted):
            page.keyboard.up(key)
        for key in sorted(wanted - held):
            page.keyboard.down(key)
        if held != wanted:
            inputs.append([frame, sorted(wanted)])
        held = wanted
        if mode == "play":
            if end == last and not s["active"]:
                completed = True
                break
            if encounters[last]["steps"] > 800:
                failure = f"Agent stuck at {last}"
                break
        elif mode == "story":
            line = page.locator("#line").inner_text()
            story.append(line)
            page.keyboard.press("Enter")
        elif mode == "loss":
            losses += 1
            if losses > 4:
                failure = "Exceeded retry budget"
                break
            page.get_by_role("button", name="Retry encounter").click(force=True)
        elif mode == "ending":
            completed = True
            if capture:
                page.screenshot(path=str(out / "ending.jpg"), type="jpeg", quality=78)
            break
        else:
            failure = f"Unexpected mode {mode}"
            break
        page.evaluate("advanceFrames(8)")
        frame += 8
    else:
        failure = "Agent exceeded the run frame budget"
    summarize_encounters(encounters, events)
    gates = {}
    if not start and not end:
        gates = {
            "ending": mode == "ending",
            "all_encounters": set(encounters)
            == {f"{i}.{j}" for i in range(1, 6) for j in range(1, 4)},
            "all_cleared": all(m["cleared"] for m in encounters.values()),
            "both_locks": freed == 2,
            "carried_brother": carry,
            "boss_phases": {("bunny", 1), ("cotton", 1), ("cotton", 2)} <= phases,
            "broken_press": any(m["broken"].get("press") for m in encounters.values()),
        }
    stored_best = page.evaluate("storage.read('best.v2')")
    if require_best:
        gates["saved_personal_best"] = (
            mode == "ending"
            and stored_best == s.get("score")
            and stored_best is not None
        )
    completed = completed and all(gates.values())
    summary = {
        "completed": completed,
        "gates": gates,
        "style": style,
        "seed": seed,
        "frames": frame,
        "losses": losses,
        "encounters": encounters,
        "carry": carry,
        "freed": freed,
        "boss_phases": sorted(phases),
        "story_panels": len(story),
        "errors": errors,
        "failure": failure,
        "url": url,
        "title": page.title(),
        "final_mode": mode,
        "final_score": s.get("score"),
        "stored_personal_best": stored_best,
        "viewport": [960, 540],
        "input_sample_frames": 8,
        "game_files_sha256": fingerprint,
    }
    if not completed:
        page.screenshot(path=str(out / "failure.jpg"), type="jpeg", quality=80)
        (out / "last-state.json").write_text(json.dumps(s, indent=2))
    (out / "report.json").write_text(json.dumps(summary, indent=2))
    with (out / "events.jsonl").open("w") as f:
        for ev in events:
            print(json.dumps(ev), file=f)
    (out / "inputs.json").write_text(json.dumps(inputs))
    ctx.close()
    print(
        f"{style} completed={completed}, encounters={len(encounters)}, losses={losses}, frames={frame}, errors={errors}",
        flush=True,
    )
    return completed and not errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=QA.parent)
    parser.add_argument("--url")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument(
        "--styles", nargs="+", choices=STYLES + DIAGNOSTIC_STYLES, default=list(STYLES)
    )
    parser.add_argument("--seeds", nargs="+", type=int, default=[73])
    parser.add_argument("--max-ticks", type=int, default=5000)
    parser.add_argument("--capture", action="store_true")
    parser.add_argument(
        "--require-best",
        action="store_true",
        help="Verify the end score is the personal best in a fresh campaign profile",
    )
    parser.add_argument("--start", help="Optional stage.wave checkpoint, 1-based")
    parser.add_argument("--end", help="Stop after clearing stage.wave, 1-based")
    args = parser.parse_args()
    if args.max_ticks < 1:
        parser.error("--max-ticks must be positive")
    fingerprint = None if args.url else build_fingerprint(args.root)
    passed = True
    with serve(args.root) as local, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"],
        )
        for style in args.styles:
            for seed in args.seeds:
                passed &= run(
                    browser,
                    args.url or local,
                    args.out / f"{style}-{seed}",
                    style,
                    seed,
                    args.max_ticks,
                    args.capture,
                    args.start,
                    args.end,
                    fingerprint,
                    args.require_best,
                )
        browser.close()
    raise SystemExit(0 if passed else 1)


if __name__ == "__main__":
    main()
