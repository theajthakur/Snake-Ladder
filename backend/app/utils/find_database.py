"""For the tools you run on your own computer: some networks can't look up the database's address."""
import json
import os
import socket
from urllib.parse import quote
from urllib.request import urlopen

from psycopg.conninfo import conninfo_to_dict


def find_database() -> None:
    """Asks Google's public DNS when the normal lookup fails. Only the server's name is sent."""
    host = conninfo_to_dict(os.getenv("NEON_DB_URI", "").strip()).get("host")
    if not host:
        return
    try:
        socket.getaddrinfo(host, 5432)
        return
    except OSError:
        pass
    try:
        with urlopen(f"https://dns.google/resolve?name={quote(host)}&type=A", timeout=8) as answer:
            found = [a["data"] for a in json.load(answer).get("Answer", []) if a["type"] == 1]
    except (OSError, ValueError):
        return
    if found:
        # Read by the Postgres driver. The name is still used to check the server's certificate.
        os.environ["PGHOSTADDR"] = found[0]
