"""Create an editable daily content plan; nothing is posted automatically."""
import argparse
import csv
import json
import sys
from datetime import date, timedelta
from pathlib import Path

def load_hooks(path: Path | None = None):
    with (path or Path(__file__).with_name("hooks.json")).open(encoding="utf-8") as file:
        return json.load(file)

def plan(start: date, topics: list[str], days: int = 30, hooks=None) -> list[dict]:
    clean = [topic.strip() for topic in topics if topic.strip()]
    if not clean:
        raise ValueError("Provide at least one non-empty topic.")
    if not 1 <= days <= 366:
        raise ValueError("days must be between 1 and 366")
    hooks = load_hooks() if hooks is None else hooks
    if not hooks:
        raise ValueError("At least one hook is required.")
    return [{"date": (start + timedelta(days=i)).isoformat(),
             "topic": clean[i % len(clean)], "format": hooks[i % len(hooks)]["format"],
             "draft_hook": hooks[i % len(hooks)]["template"].replace("{topic}", clean[i % len(clean)]),
             "status": "draft"} for i in range(days)]

def write_csv(rows, stream):
    writer = csv.DictWriter(stream, fieldnames=["date", "topic", "format", "draft_hook", "status"])
    writer.writeheader()
    writer.writerows(rows)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start", required=True, type=date.fromisoformat)
    parser.add_argument("--topic", required=True, action="append")
    parser.add_argument("--days", type=int, default=30)
    parser.add_argument("--output", type=Path, help="Output CSV file (otherwise stdout).")
    args = parser.parse_args()
    try:
        rows = plan(args.start, args.topic, args.days)
        if args.output:
            with args.output.open("x", encoding="utf-8-sig", newline="") as file:
                write_csv(rows, file)
        else:
            write_csv(rows, sys.stdout)
    except (ValueError, OSError) as exc:
        parser.error(str(exc))

if __name__ == "__main__":
    main()
