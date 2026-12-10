"""Measure wall-clock rAF cadence for a short real-keyboard fight in Chromium."""

import argparse
import json
import os
import statistics
from pathlib import Path

from campaign_review import serve
from playwright.sync_api import sync_playwright


def measure(root, seconds):
    with serve(root) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.goto(url)
        page.locator("#start:enabled").click()
        while page.locator("#next").is_visible():
            page.keyboard.press("Enter")
        page.keyboard.down("d")
        page.wait_for_timeout(650)
        page.keyboard.down("j")
        page.wait_for_timeout(250)
        page.keyboard.up("d")
        result = page.evaluate(
            """seconds => new Promise(resolve => {
                const gaps = [];
                let started, last;
                function sample(now) {
                    if (started === undefined) started = now;
                    if (last !== undefined) gaps.push(now - last);
                    last = now;
                    if (now - started >= seconds * 1000) resolve(gaps);
                    else requestAnimationFrame(sample);
                }
                requestAnimationFrame(sample);
            })""",
            seconds,
        )
        page.keyboard.up("j")
        browser.close()
    ordered = sorted(result)
    return {
        "viewport": [1280, 720],
        "target_seconds": seconds,
        "raf_intervals": len(result),
        "duration_ms": round(sum(result), 3),
        "median_ms": round(statistics.median(result), 3),
        "p95_ms": round(ordered[int(0.95 * (len(ordered) - 1))], 3),
        "over_25_ms": sum(gap > 25 for gap in result),
        "over_50_ms": sum(gap > 50 for gap in result),
        "max_ms": round(max(result), 3),
        "samples_ms": [round(gap, 3) for gap in result],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--seconds", type=int, default=5)
    args = parser.parse_args()
    result = measure(args.root, args.seconds)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2))
    print({key: value for key, value in result.items() if key != "samples_ms"})


if __name__ == "__main__":
    main()
