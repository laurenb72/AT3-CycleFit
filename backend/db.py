import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

_client = None


def get_db():
    global _client

    mongo_uri = os.getenv("MONGO_URI")
    db_name = os.getenv("DB_NAME", "cycle_fitness_db")

    # Fail fast so startup errors are obvious during development/testing
    if not mongo_uri:
        raise RuntimeError("MONGO_URI is not set in .env")

    # Singleton client keeps connection pooling efficient across requests
    if _client is None:
        _client = MongoClient(mongo_uri)

    return _client[db_name]