"""Closes finished leaderboard days. Run it with: python -m app.daily_job"""
from app.utils.leaderboard import close_database, run_daily_job

if __name__ == "__main__":
    try:
        print(run_daily_job())
    finally:
        close_database()
