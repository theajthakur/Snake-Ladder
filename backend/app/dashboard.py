"""A private page with the site's numbers. It runs only on this computer and never changes the database.

Run it from the backend folder with: python -m app.dashboard
"""
import os
import threading
import webbrowser
from datetime import timedelta
from pathlib import Path

import psycopg
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import FileResponse

from app.utils.database import SCHEMA
from app.utils.find_database import find_database
from app.utils.leaderboard import SEED_KEY_PREFIX, public_name
from app.utils.play_stats import today

PORT = 8050
MAX_DAYS = 400
MAX_FEEDBACK = 100

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
# Other websites can't read the page by pointing their own address at this computer
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])


@app.get("/")
def page():
    return FileResponse(Path(__file__).with_name("dashboard.html"), headers={"Cache-Control": "no-store"})


@app.get("/data")
def data():
    since = today() - timedelta(days=MAX_DAYS)
    mock = SEED_KEY_PREFIX + "%"
    find_database()
    try:
        with psycopg.connect(os.getenv("NEON_DB_URI", "").strip(), connect_timeout=10, prepare_threshold=None) as conn:
            conn.read_only = True
            counts = conn.execute(
                f"select day, name, total from {SCHEMA}.play_stats where day >= %s order by day", (since,)
            ).fetchall()
            wins = conn.execute(
                f"select day, count(*), count(distinct player_key) from {SCHEMA}.wins "
                "where player_key not like %s group by day order by day", (mock,)
            ).fetchall()
            latest = conn.execute(
                f"select name, turns, players, finished_at at time zone 'Asia/Kolkata' from {SCHEMA}.wins "
                "where player_key not like %s order by finished_at desc limit 10", (mock,)
            ).fetchall()
            # The table appears when the live site first uses the database after the update that added feedback
            feedback, feedback_total = [], 0
            if conn.execute("select to_regclass(%s)", (f"{SCHEMA}.feedback",)).fetchone()[0]:
                feedback = conn.execute(
                    f"select message, mode, created_at at time zone 'Asia/Kolkata' from {SCHEMA}.feedback "
                    "order by created_at desc, id desc limit %s", (MAX_FEEDBACK,)
                ).fetchall()
                feedback_total = conn.execute(f"select count(*) from {SCHEMA}.feedback").fetchone()[0]
            size = conn.execute("select pg_database_size(current_database())").fetchone()[0]
            rows, stats_size = conn.execute(
                f"select count(*), pg_total_relation_size('{SCHEMA}.play_stats') from {SCHEMA}.play_stats"
            ).fetchone()
    except psycopg.Error as e:
        # The message can contain the database address, so only its kind is shown
        raise HTTPException(503, f"The database did not answer ({type(e).__name__}).") from e
    return {
        "today": today(),
        "counts": [{"day": d, "name": n, "total": t} for d, n, t in counts],
        "wins": [{"day": d, "wins": w, "winners": p} for d, w, p in wins],
        "latest": [{"name": public_name(n), "turns": t, "players": p, "at": at} for n, t, p, at in latest],
        "feedback": [{"message": m, "mode": mode, "at": at} for m, mode, at in feedback],
        "feedback_total": feedback_total,
        "database_bytes": size,
        "stats_rows": rows,
        "stats_bytes": stats_size,
    }


if __name__ == "__main__":
    print(f"Dashboard: http://localhost:{PORT}  (press Ctrl+C to stop)", flush=True)
    threading.Timer(1.5, webbrowser.open, [f"http://localhost:{PORT}"]).start()
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")
