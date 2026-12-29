
import os

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import scoped_session, sessionmaker
from flask_jwt_extended import create_access_token

import app as app_module
from tests.factories import UserFactory, ApplicationFactory


@pytest.fixture(scope="session")
def test_database_url():
    if os.getenv("RUN_POSTGRES_INTEGRATION") != "1":
        yield "sqlite://"
        return

    from testcontainers.postgres import PostgresContainer

    with PostgresContainer("postgres:16") as postgres:
        yield postgres.get_connection_url()


@pytest.fixture
def app(test_database_url):
    app_module.app.config.update(
        TESTING=True,
        RATELIMIT_ENABLED=False,
        SQLALCHEMY_DATABASE_URI=test_database_url,
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        JWT_SECRET_KEY="test-secret-key-for-pytest-at-least-32-characters",
        CACHE_TYPE="SimpleCache",
        CACHE_DEFAULT_TIMEOUT=1800,
    )
    app_module.limiter.enabled = False

    app_module.cache.init_app(app_module.app)

    yield app_module.app


@pytest.fixture
def db(app):
    database_url = app.config["SQLALCHEMY_DATABASE_URI"]

    engine = create_engine(database_url)
    connection = engine.connect()
    transaction = connection.begin()

    session_factory = sessionmaker(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    test_session = scoped_session(session_factory)

    app_module.db.session = test_session

    with app.app_context():
        app_module.db.metadata.create_all(bind=connection)

        yield app_module.db

        test_session.remove()

        if transaction.is_active:
            transaction.rollback()

        connection.close()
        engine.dispose()


@pytest.fixture
def factories(db):
    UserFactory._meta.sqlalchemy_session = db.session
    ApplicationFactory._meta.sqlalchemy_session = db.session

    yield {
        "user": UserFactory,
        "application": ApplicationFactory,
    }

    UserFactory._meta.sqlalchemy_session = None
    ApplicationFactory._meta.sqlalchemy_session = None


@pytest.fixture
def auth_user(db, factories):
    user = factories["user"].create()
    db.session.flush()

    return user


@pytest.fixture
def admin_user(db, factories):
    admin = factories["user"].create(
        role=app_module.Role.ADMIN
    )
    db.session.flush()

    return admin


@pytest.fixture
def admin_headers(app, admin_user):
    with app.app_context():
        access_token = create_access_token(
            identity=str(admin_user.id)
        )

    return {
        "Authorization": f"Bearer {access_token}"
    }


@pytest.fixture
def auth_headers(app, auth_user):
    with app.app_context():
        access_token = create_access_token(
            identity=str(auth_user.id)
        )

    return {
        "Authorization": f"Bearer {access_token}"
    }


@pytest.fixture
def client(app, db, auth_headers):
    test_client = app.test_client()

    test_client.environ_base["HTTP_AUTHORIZATION"] = (
        auth_headers["Authorization"]
    )

    return test_client


@pytest.fixture
def service(db):
    return app_module.application_service
