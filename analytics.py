"""Calculate transparent engagement metrics from manually exported CSV data."""
import argparse
import csv
import json
from pathlib import Path

FIELDS = ("impressions", "likes", "replies", "reposts", "bookmarks")
SIGNALS = FIELDS[1:]

def read_count(value: str, name: str) -> int:
    try:
        n = int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{name} must be a non-negative integer") from exc
    if n < 0:
        raise ValueError(f"{name} must be non-negative")
    return n

def summarize(rows) -> dict:
    totals = dict.fromkeys(FIELDS, 0)
    posts = 0
    for row in rows:
        posts += 1
        for field in FIELDS:
            totals[field] += read_count(row.get(field), field)
    engagements = sum(totals[field] for field in SIGNALS)
    return {"posts": posts, **totals, "engagements": engagements,
            "engagement_rate_percent": round(100 * engagements / totals["impressions"], 2) if totals["impressions"] else None}

def analyze_csv(path: str | Path) -> dict:
    with open(path, encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        missing = set(FIELDS) - set(reader.fieldnames or [])
        if missing:
            raise ValueError("Missing CSV columns: " + ", ".join(sorted(missing)))
        return summarize(reader)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_file")
    args = parser.parse_args()
    try:
        print(json.dumps(analyze_csv(args.csv_file), indent=2))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))

if __name__ == "__main__":
    main()
