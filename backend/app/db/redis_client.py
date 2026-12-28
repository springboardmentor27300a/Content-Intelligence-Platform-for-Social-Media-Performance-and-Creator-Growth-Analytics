import logging
import json
import redis
import fakeredis
from typing import Optional, Any
from app.core.config import settings

logger = logging.getLogger(__name__)

class RedisManager:
    def __init__(self):
        self.client = None
        self.is_mock = False
        self._init_client()

    def _init_client(self):
        try:
            r = redis.Redis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_timeout=5.0,
                socket_connect_timeout=5.0
            )
            r.ping()
            self.client = r
            self.is_mock = False
            logger.info("Successfully connected to Redis at %s", settings.REDIS_URL.split("@")[-1])
        except Exception as e:
            logger.warning("Redis server unavailable (%s). Falling back to fakeredis in-memory cache.", e)
            self.client = fakeredis.FakeRedis(decode_responses=True)
            self.is_mock = True

    def get(self, key: str) -> Optional[str]:
        try:
            return self.client.get(key)
        except Exception as e:
            logger.error("Redis get error: %s", e)
            return None

    def get_json(self, key: str) -> Optional[Any]:
        val = self.get(key)
        if val:
            try:
                return json.loads(val)
            except Exception:
                return None
        return None

    def set(self, key: str, value: str, ex: Optional[int] = 300) -> bool:
        try:
            return bool(self.client.set(key, value, ex=ex))
        except Exception as e:
            logger.error("Redis set error: %s", e)
            return False

    def set_json(self, key: str, value: Any, ex: Optional[int] = 300) -> bool:
        try:
            val_str = json.dumps(value)
            return self.set(key, val_str, ex=ex)
        except Exception as e:
            logger.error("Redis set_json error: %s", e)
            return False

    def delete(self, *keys: str) -> int:
        try:
            if keys:
                return self.client.delete(*keys)
            return 0
        except Exception as e:
            logger.error("Redis delete error: %s", e)
            return 0

    def check_health(self) -> dict:
        try:
            self.client.ping()
            return {
                "status": "healthy",
                "connected": True,
                "is_fallback_mock": self.is_mock,
                "type": "fakeredis" if self.is_mock else "redis"
            }
        except Exception as e:
            return {
                "status": "unhealthy",
                "connected": False,
                "error": str(e)
            }

redis_client = RedisManager()
