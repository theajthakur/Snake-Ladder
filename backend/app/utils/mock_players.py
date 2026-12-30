"""A made-up number of players, for testing the home page. It is never shown to real visitors."""
import time

BUCKET_MS = 300_000
MASK = 0xFFFFFFFF


def dynamic_number(now_ms: int | None = None) -> int:
    """3000 to 17000. Changes every 5 minutes, and is the same for everyone at the same moment."""
    if now_ms is None:
        now_ms = time.time_ns() // 1_000_000
    # The & MASK keeps every step in 32 bits, like Math.imul in JavaScript
    x = (now_ms // BUCKET_MS) & MASK
    x = ((x ^ (x >> 16)) * 0x45D9F3B) & MASK
    x = ((x ^ (x >> 16)) * 0x45D9F3B) & MASK
    x ^= x >> 16

    x ^= x >> 15
    x = (x * 0x2C1B3C6D) & MASK
    x ^= x >> 12
    x = (x * 0x297A2D39) & MASK
    x ^= x >> 15
    return 3000 + x % 14001
