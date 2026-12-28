import json
import logging
import time

from fastapi import WebSocket
from redis import Redis as SyncRedis
from redis.asyncio import Redis

from app.core.config import get_settings

_redis: Redis | None = None
_sync_redis: SyncRedis | None = None
logger = logging.getLogger(__name__)


async def connect_realtime() -> None:
    global _redis, _sync_redis
    url = get_settings().redis_url
    if url:
        _redis = Redis.from_url(url, decode_responses=True, health_check_interval=30)
        await _redis.ping()
        _sync_redis = SyncRedis.from_url(url, decode_responses=True, socket_timeout=2, socket_connect_timeout=2)


async def close_realtime() -> None:
    global _redis, _sync_redis
    if _redis is not None:
        await _redis.aclose()
        _redis = None
    if _sync_redis is not None:
        _sync_redis.close()
        _sync_redis = None


def publish_tracking_sync(request_id: str, event: dict[str, object]) -> None:
    if _sync_redis is None:
        return
    try:
        _sync_redis.publish(f"delivery:tracking:{request_id}", json.dumps(event, separators=(",", ":")))
    except Exception:
        logger.exception("Could not publish delivery tracking event")


async def stream_tracking(websocket: WebSocket, request_id: str, expires_at: float) -> None:
    if _redis is None:
        await websocket.close(code=1013, reason="Live tracking is not configured")
        return
    pubsub = _redis.pubsub()
    await pubsub.subscribe(f"delivery:tracking:{request_id}")
    try:
        while True:
            if time.time() >= expires_at:
                await websocket.close(code=4401, reason="Tracking access expired")
                break
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if message and message.get("data"):
                payload = str(message["data"])
                await websocket.send_text(payload)
                try:
                    event = json.loads(payload)
                except json.JSONDecodeError:
                    event = {}
                if event.get("state") in {"DELIVERED", "CANCELLED", "RETURNED", "FAILED"}:
                    await websocket.close(code=1000, reason="Delivery tracking ended")
                    break
            else:
                await websocket.send_json({"type": "heartbeat"})
    finally:
        await pubsub.unsubscribe(f"delivery:tracking:{request_id}")
        await pubsub.aclose()
