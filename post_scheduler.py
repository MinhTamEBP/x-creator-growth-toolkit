"""Convert a proposed posting time to several audience time zones."""
import argparse
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

DEFAULT_TARGETS = ("Asia/Ho_Chi_Minh", "America/New_York", "Asia/Tokyo", "America/Sao_Paulo")

def localize(value: str, zone: str, fold: int | None = None) -> datetime:
    """Require an unambiguous wall-clock time (or explicit fold during DST)."""
    dt = datetime.fromisoformat(value)
    if dt.tzinfo is not None:
        raise ValueError("Use a local date/time without an offset; specify --source.")
    tz = ZoneInfo(zone)
    candidates = []
    for f in (0, 1):
        aware = dt.replace(tzinfo=tz, fold=f)
        back = aware.astimezone(timezone.utc).astimezone(tz)
        if back.replace(tzinfo=None) == dt and back.fold == f:
            candidates.append(aware)
    if not candidates:
        raise ValueError("This local time does not exist (daylight-saving transition).")
    if len(candidates) == 2 and fold is None:
        raise ValueError("Ambiguous local time; choose --fold 0 (first) or 1 (second).")
    if len(candidates) == 1:
        if fold is not None and fold != candidates[0].fold:
            raise ValueError("--fold does not match the selected local time.")
        return candidates[0]
    return candidates[fold]

def convert_time(value: str, source: str, targets: list[str] | tuple[str, ...] = DEFAULT_TARGETS, fold: int | None = None) -> dict[str, str]:
    if fold not in (None, 0, 1):
        raise ValueError("fold must be 0 or 1")
    instant = localize(value, source, fold)
    return {target: instant.astimezone(ZoneInfo(target)).isoformat(timespec="minutes") for target in targets}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("when", help='Local date/time, e.g. "2027-01-01T20:30"')
    parser.add_argument("--source", default="Asia/Ho_Chi_Minh")
    parser.add_argument("--target", action="append", help="IANA time zone; repeat for multiple targets.")
    parser.add_argument("--fold", type=int, choices=(0,1))
    args = parser.parse_args()
    try:
        for zone, stamp in convert_time(args.when, args.source, args.target or DEFAULT_TARGETS, args.fold).items():
            print(f"{zone:24} {stamp}")
    except (ValueError, ZoneInfoNotFoundError) as exc:
        parser.error(str(exc))

if __name__ == "__main__":
    main()
