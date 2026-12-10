"""Reproduce a failed encounter and exercise Retry and Continue with real controls."""

import argparse
import json
import os
from pathlib import Path

from campaign_review import serve, start_campaign
from playwright.sync_api import sync_playwright


def verify(browser, url, checkpoint, seed, attack):
    ctx, page, errors = start_campaign(browser, url, seed, checkpoint)
    if attack:
        page.keyboard.down(attack)
    for elapsed in range(0, 60 * 105, 12):
        observation = page.evaluate("observeCampaign()")
        if observation["mode"] == "loss":
            break
        if observation["mode"] != "play":
            raise AssertionError(f"Expected an encounter, got {observation['mode']}")
        page.evaluate("advanceFrames(12)")
    else:
        raise AssertionError("Expected the unprotected encounter to fail")
    if attack:
        page.keyboard.up(attack)
    heading = page.locator("#modal-content h2").inner_text()
    retry = page.get_by_role("button", name="Retry encounter")
    assert retry.is_visible()
    retry.click(force=True)
    after = page.evaluate("observeCampaign()")
    stage, wave = map(int, checkpoint.split("."))
    assert (after["stage"], after["wave"], after["player"]["hp"]) == (stage, wave, 100)
    page.reload()
    page.wait_for_function("!document.querySelector('#start').disabled", polling=20)
    assert "continue" in page.locator("#start").inner_text().lower()
    page.locator("#start").click(force=True)
    assert page.evaluate("state.mode") == "play"
    assert page.evaluate("state.game.wave + 1") == wave
    assert page.evaluate("state.game.stage + 1") == stage
    ctx.close()
    assert not errors, errors
    return {
        "start": checkpoint,
        "style": attack or "idle",
        "seed": seed,
        "elapsed_frames": elapsed,
        "loss_message": heading,
        "retry_hp": after["player"]["hp"],
        "retry_at_wave": after["wave"],
        "reload_continue": True,
        "console_errors": errors,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    with serve(args.root) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"],
        )
        cases = [
            verify(browser, url, "1.1", 73, None),
            verify(browser, url, "2.3", 73, "j"),
        ]
        browser.close()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(cases, indent=2))
    print(cases)


if __name__ == "__main__":
    main()
