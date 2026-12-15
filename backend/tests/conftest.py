import os
import secrets
import tempfile
from pathlib import Path

import pytest

# Always isolate tests from the configured application database.
temp = tempfile.TemporaryDirectory()
os.environ.update(
    DATABASE_URL=os.getenv(
        "TEST_DATABASE_URL", f"sqlite:///{Path(temp.name) / 'tests.sqlite'}"
    ),
    JWT_SECRET=secrets.token_hex(32),
    COOKIE_SECURE="false",
    GROQ_API_KEY="",
)

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.auth import buckets  # noqa: E402
from app.database import Base, engine, session  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    buckets.clear()
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
    with engine.connect() as conn:
        tx = conn.begin()
        if engine.dialect.name == "sqlite":
            conn.exec_driver_sql("PRAGMA foreign_keys=ON")
            conn.exec_driver_sql("BEGIN")

        def override():
            with Session(
                conn, join_transaction_mode="create_savepoint", expire_on_commit=False
            ) as db:
                yield db

        app.dependency_overrides[session] = override
        with TestClient(app, headers={"X-CareerPilot": "1"}) as c:
            yield c
        app.dependency_overrides.clear()
        tx.rollback()
