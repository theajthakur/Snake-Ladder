"""Closes finished leaderboard days and archives old months. Run it with: python -m app.daily_job"""
from app.utils.database import close_database
from app.utils.leaderboard import run_daily_job

if __name__ == "__main__":
    try:
        print(run_daily_job())
    finally:
        close_database()
