import logging
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from app.core.config import settings

logger = logging.getLogger(__name__)

class MongoManager:
    def __init__(self):
        self.client = None
        self.db = None
        self.is_connected = False
        self._init_connection()

    def _init_connection(self):
        try:
            self.client = MongoClient(
                settings.MONGODB_URL,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000
            )
            # Test connection with ping
            self.client.admin.command('ping')
            self.db = self.client[settings.MONGODB_DB_NAME]
            self.is_connected = True
            logger.info("Successfully connected to MongoDB at %s (db: %s)", settings.MONGODB_URL.split("@")[-1], settings.MONGODB_DB_NAME)
        except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
            logger.warning("MongoDB not available or ping timed out (%s). Operating in memory-mock fallback mode.", e)
            self.client = None
            self.db = None
            self.is_connected = False

    def get_collection(self, collection_name: str):
        if self.is_connected and self.db is not None:
            return self.db[collection_name]
        return None

    def check_health(self) -> dict:
        try:
            if not self.is_connected:
                self._init_connection()
            if self.is_connected and self.client:
                self.client.admin.command('ping')
                return {
                    "status": "healthy",
                    "connected": True,
                    "database": settings.MONGODB_DB_NAME
                }
            return {
                "status": "fallback_mock",
                "connected": False,
                "note": "MongoDB server ping timed out; mock memory fallback active"
            }
        except Exception as e:
            return {
                "status": "unhealthy",
                "connected": False,
                "error": str(e)
            }

mongo_manager = MongoManager()

def get_mongo_db():
    return mongo_manager.db
