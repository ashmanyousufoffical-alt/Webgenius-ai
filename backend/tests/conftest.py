import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.rate_limit import export_limiter, generation_limiter, login_limiter, register_limiter
from app.main import app


@pytest.fixture()
def db_session():
    """Fresh in-memory database per test; never touches the real SQLite file."""
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = Session()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def client(db_session):
    def _override():
        yield db_session

    app.dependency_overrides[get_db] = _override
    login_limiter.clear()
    generation_limiter.clear()
    export_limiter.clear()
    register_limiter.clear()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def register(client, email="ada@example.com", password="correct horse", name="Ada"):
    return client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
