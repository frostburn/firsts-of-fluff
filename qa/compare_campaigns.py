"""Summarize campaign_review.py folders for a paired comparison."""

import argparse
import json
from collections import Counter
from pathlib import Path


def gather(root):
    reports = {}
    for path in sorted(root.glob("*/report.json")):
        record = json.loads(path.read_text())
        rooms = list(record["encounters"].values())
        actions = Counter()
        for room in rooms:
            actions.update(room["actions"])
        reports[(record["style"], record["seed"])] = {
            "ending": record["final_mode"] == "ending",
            "passes": record["completed"],
            "rooms": len(rooms),
            "seconds": round(record["frames"] / 60, 2),
            "damage": sum(r["damage_received"] for r in rooms),
            "escort_damage": sum(r["patch_damage"] for r in rooms),
            "throws": sum(r["throws"] for r in rooms),
            "boss_swings": sum(
                r.get("swings", {}).get(boss, 0)
                for r in rooms
                for boss in ("bunny", "cotton")
            ),
            "repairs": actions["repair"],
            "losses": record["losses"],
        }
    return reports


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("previous", type=Path)
    parser.add_argument("current", type=Path)
    args = parser.parse_args()
    previous = gather(args.previous)
    current = gather(args.current)
    if not previous or not current:
        parser.error("Both folders must contain style-seed/report.json files.")
    matched = sorted(previous.keys() & current.keys())
    if not matched:
        parser.error("No matching policy/seed pair.")
    print(
        "| Policy | Seed | Completion | Seconds | Bear damage | Patch damage | Boss swings | Throws | Repairs | Losses |"
    )
    print("| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
    for policy, seed in matched:
        before, after = previous[policy, seed], current[policy, seed]

        print(
            f"| {policy} | {seed} | "
            + " | ".join(
                f"{before[key]} → {after[key]}"
                for key in (
                    "passes",
                    "seconds",
                    "damage",
                    "escort_damage",
                    "boss_swings",
                    "throws",
                    "repairs",
                    "losses",
                )
            )
            + " |"
        )
    unpaired = sorted(previous.keys() ^ current.keys())
    if unpaired:
        print("\nUnpaired runs excluded from the table:", unpaired)


if __name__ == "__main__":
    main()
