"""Clean whitespace and count Unicode code points without rewriting a post."""
import argparse
import sys
from pathlib import Path

def format_post(text: str) -> str:
    """Preserve content, Unicode, punctuation and line breaks; trim edge whitespace."""
    return "\n".join(line.rstrip() for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")).strip()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", nargs="?", type=Path, help="UTF-8 draft, or stdin if omitted")
    args = parser.parse_args()
    try:
        draft = args.file.read_text(encoding="utf-8") if args.file else sys.stdin.read()
    except (OSError, UnicodeError) as exc:
        parser.error(str(exc))
    formatted = format_post(draft)
    print(formatted)
    print(f"Unicode code points: {len(formatted)} (not X's weighted character count)", file=sys.stderr)

if __name__ == "__main__":
    main()
