"""Prints who played, finished, came back and shared. Run it with: python -m app.stats_report [days]"""
import sys
from collections import defaultdict
from datetime import timedelta

from app.utils.database import SCHEMA, close_database, database
from app.utils.find_database import find_database
from app.utils.play_stats import RETURN_DAYS, today

KIND_NAMES = {
    "computer": "Against the computer",
    "online_friends": "Online, private room",
    "online_public": "Online, public room",
    "one_device": "Same device",
    "share_link": "From a shared result",
    "daily": "Daily challenge",
    "classroom": "Classroom",
}


def percent(part: int, whole: int) -> str:
    return f"{100 * part / whole:.0f}%" if whole else "-"


def report(days: int) -> str:
    last = today()
    first = last - timedelta(days=days - 1)
    with database() as conn:
        rows = conn.execute(
            f"select day, name, total from {SCHEMA}.play_stats where day between %s and %s", (first, last)
        ).fetchall()
    if not rows:
        return "Nothing counted yet."

    totals = defaultdict(int)
    per_day = defaultdict(lambda: defaultdict(int))
    for day, name, total in rows:
        totals[name] += total
        per_day[day][name] += total

    def group(counts, prefix):
        return sum(v for k, v in counts.items() if k.startswith(prefix))

    lines = [f"{first:%d %b %Y} to {last:%d %b %Y}", "", "Day      People   New  Back  Games  Finished  Shared  Opened"]
    for day in sorted(per_day):
        c = per_day[day]
        new, back = c["players.new"], c["players.returning"]
        lines.append(
            f"{day:%d %b}  {new + back:7}{new:6}{back:6}{group(c, 'started.'):7}{group(c, 'finished.'):10}"
            f"{group(c, 'shared.'):8}{group(c, 'opened.'):8}"
        )

    started = group(totals, "started.")
    lines += ["", f"{'Game type':24}{'Started':>8}{'Of all':>8}{'Finished':>10}{'Completed':>11}"]
    for kind in sorted(KIND_NAMES, key=lambda k: -totals[f"started.{k}"]):
        s, f = totals[f"started.{kind}"], totals[f"finished.{kind}"]
        lines.append(f"{KIND_NAMES[kind]:24}{s:8}{percent(s, started):>8}{f:10}{percent(f, s):>11}")

    lines += ["", "Shares           Sent  Opened"]
    for what, label in (("result", "Result"), ("daily", "Daily challenge"), ("invite", "Room invite")):
        lines.append(f"{label:16}{totals[f'shared.{what}']:5}{totals[f'opened.{what}']:8}")
    lines.append(f"New players who came from a share: {totals['players.new_from_share']}")

    lines += ["", "New players who came back"]
    lines.append(f"{'On any later day':18}{percent(totals['came_back.ever'], totals['players.new']):>5}")
    for n in RETURN_DAYS:
        # Only people who have had the chance: their day n is over
        due = [c for day, c in per_day.items() if day + timedelta(days=n) < last]
        lines.append(f"{f'After {n} days' if n > 1 else 'The next day':18}"
                     f"{percent(sum(c[f'came_back.day_{n}'] for c in due), sum(c['players.new'] for c in due)):>5}")
    return "\n".join(lines)


if __name__ == "__main__":
    find_database()
    try:
        print(report(max(1, int(sys.argv[1])) if len(sys.argv) > 1 else 30))
    finally:
        close_database()
