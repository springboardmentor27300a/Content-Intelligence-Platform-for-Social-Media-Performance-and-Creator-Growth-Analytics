import os
import sys
import pytest
from fastapi.testclient import TestClient

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.main import app
from app.db.postgres import Base, engine, SessionLocal
from app.core.security import get_password_hash, create_access_token
from app.models.user import Role, User, CreatorProfile, AgencyProfile
from scripts.seed_data import seed_database

TEST_PASSWORD = os.getenv("SEED_DEMO_PASSWORD", "CiPytestAuth#942")

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    os.environ.setdefault("SEED_DEMO_PASSWORD", TEST_PASSWORD)
    seed_database()
    yield

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

@pytest.fixture
def creator_token(client):
    db = SessionLocal()
    user = db.query(User).filter(User.email == "creator@creatoriq.com").first()
    if not user:
        role = db.query(Role).filter(Role.name == "Creator").first()
        user = User(
            email="creator@creatoriq.com",
            hashed_password=get_password_hash(TEST_PASSWORD),
            full_name="Alex Rivera",
            role_id=role.id,
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.flush()
        db.add(CreatorProfile(user_id=user.id, handle="@alexrivera_tech", niche="Tech"))
        db.commit()
    token = create_access_token(user.id, extra_claims={"role": "Creator"})
    db.close()
    return token

@pytest.fixture
def agency_token(client):
    db = SessionLocal()
    user = db.query(User).filter(User.email == "agency@creatoriq.com").first()
    if not user:
        role = db.query(Role).filter(Role.name == "Agency").first()
        user = User(
            email="agency@creatoriq.com",
            hashed_password=get_password_hash(TEST_PASSWORD),
            full_name="Apex Talent",
            role_id=role.id,
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.flush()
        db.add(AgencyProfile(user_id=user.id, agency_name="Apex Management"))
        db.commit()
    token = create_access_token(user.id, extra_claims={"role": "Agency"})
    db.close()
    return token

@pytest.fixture
def admin_token(client):
    db = SessionLocal()
    user = db.query(User).filter(User.email == "admin@creatoriq.com").first()
    if not user:
        role = db.query(Role).filter(Role.name == "Administrator").first()
        user = User(
            email="admin@creatoriq.com",
            hashed_password=get_password_hash(TEST_PASSWORD),
            full_name="System Admin",
            role_id=role.id,
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.commit()
    token = create_access_token(user.id, extra_claims={"role": "Administrator"})
    db.close()
    return token
