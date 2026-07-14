from __future__ import annotations

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.session import Base, get_session
from app.main import app

TEST_DATABASE_URL = "sqlite+aiosqlite://"


@pytest_asyncio.fixture
async def db_session():
    engine = create_async_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    async with session_factory() as session:
        yield session

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def client(db_session):
    async def override_get_session():
        yield db_session

    app.dependency_overrides[get_session] = override_get_session
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
    app.dependency_overrides.pop(get_session, None)


@pytest_asyncio.fixture
async def auth_token(client):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "admin@school.com",
            "username": "admin",
            "password": "password123",
            "full_name": "Admin User",
            "role": "admin",
        },
    )
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@school.com", "password": "password123"},
    )
    return resp.json()["access_token"]


@pytest.mark.asyncio
async def test_create_student(client, auth_token):
    response = await client.post(
        "/api/v1/students/",
        json={
            "student_id": "STU001",
            "first_name": "John",
            "last_name": "Doe",
            "email": "john.doe@school.com",
            "department": "Science",
            "class_name": "Grade 10",
            "section": "A",
            "admission_year": 2024,
        },
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["student_id"] == "STU001"
    assert data["full_name"] == "John Doe"
    assert data["department"] == "Science"


@pytest.mark.asyncio
async def test_get_students(client, auth_token):
    await client.post(
        "/api/v1/students/",
        json={"student_id": "STU002", "first_name": "Jane", "last_name": "Smith"},
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    response = await client.get(
        "/api/v1/students/",
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["total"] >= 1
    assert len(data["items"]) >= 1


@pytest.mark.asyncio
async def test_get_student_by_id(client, auth_token):
    create_resp = await client.post(
        "/api/v1/students/",
        json={"student_id": "STU003", "first_name": "Bob", "last_name": "Brown"},
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    student_id = create_resp.json()["id"]

    response = await client.get(
        f"/api/v1/students/{student_id}",
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert response.status_code == 200
    assert response.json()["student_id"] == "STU003"


@pytest.mark.asyncio
async def test_update_student(client, auth_token):
    create_resp = await client.post(
        "/api/v1/students/",
        json={"student_id": "STU004", "first_name": "Alice", "last_name": "Green"},
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    student_id = create_resp.json()["id"]

    response = await client.put(
        f"/api/v1/students/{student_id}",
        json={"first_name": "Alicia", "department": "Math"},
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert response.status_code == 200
    assert response.json()["first_name"] == "Alicia"


@pytest.mark.asyncio
async def test_delete_student(client, auth_token):
    create_resp = await client.post(
        "/api/v1/students/",
        json={"student_id": "STU005", "first_name": "Delete", "last_name": "Me"},
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    student_id = create_resp.json()["id"]

    response = await client.delete(
        f"/api/v1/students/{student_id}",
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert response.status_code == 200
