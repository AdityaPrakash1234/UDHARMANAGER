import os
import sys

import pytest

# Ensure backend root is on sys.path
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app import create_app
from app.config import database as db_config
from app.models import Base
from app.utils.security import login_rate_limiter


@pytest.fixture()
def app(tmp_path):
    db_file = tmp_path / "test_udharmanager.db"
    db_url = f"sqlite:///{db_file}"
    login_rate_limiter.reset()

    flask_app = create_app({"TESTING": True, "DATABASE_URL": db_url})
    Base.metadata.create_all(bind=db_config.engine)
    yield flask_app
    Base.metadata.drop_all(bind=db_config.engine)
    db_config.engine.dispose()


@pytest.fixture()
def client(app):
    return app.test_client()
