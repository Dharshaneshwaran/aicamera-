from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    ConflictException,
    ForbiddenException,
    NotFoundException,
    UnauthorizedException,
)
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, UserResponse, UserUpdateRequest


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def register(self, request: RegisterRequest) -> User:
        existing = await self.db.execute(
            select(User).where(
                (User.email == request.email) | (User.username == request.username)
            )
        )
        if existing.scalar_one_or_none():
            raise ConflictException("Email or username already exists")

        user = User(
            email=request.email,
            username=request.username,
            hashed_password=hash_password(request.password),
            full_name=request.full_name,
            role=request.role,
            department=request.department,
        )
        self.db.add(user)
        await self.db.flush()
        return user

    async def login(self, request: LoginRequest) -> tuple[User, str, str]:
        result = await self.db.execute(
            select(User).where(User.email == request.email)
        )
        user = result.scalar_one_or_none()

        if not user or not verify_password(request.password, user.hashed_password):
            raise UnauthorizedException("Invalid email or password")

        if not user.is_active:
            raise ForbiddenException("Account is deactivated")

        user.last_login = datetime.now(timezone.utc)
        access_token = create_access_token({"sub": str(user.id)})
        refresh_token = create_refresh_token({"sub": str(user.id)})
        user.refresh_token = refresh_token
        await self.db.flush()

        return user, access_token, refresh_token

    async def refresh_token(self, refresh_token: str) -> tuple[User, str, str]:
        payload = decode_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise UnauthorizedException("Invalid refresh token")

        user_id = payload.get("sub")
        if not user_id:
            raise UnauthorizedException("Invalid token payload")

        result = await self.db.execute(select(User).where(User.id == int(user_id)))
        user = result.scalar_one_or_none()

        if not user or not user.is_active:
            raise UnauthorizedException("User not found or inactive")

        if user.refresh_token != refresh_token:
            raise UnauthorizedException("Refresh token has been revoked")

        new_access = create_access_token({"sub": str(user.id)})
        new_refresh = create_refresh_token({"sub": str(user.id)})
        user.refresh_token = new_refresh
        await self.db.flush()

        return user, new_access, new_refresh

    async def logout(self, user: User) -> None:
        user.refresh_token = None
        await self.db.flush()

    async def get_current_user(self, user_id: int) -> User:
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise NotFoundException("User", user_id)
        return user

    async def update_user(
        self, user: User, request: UserUpdateRequest
    ) -> User:
        if request.full_name is not None:
            user.full_name = request.full_name
        if request.department is not None:
            user.department = request.department
        if request.avatar_url is not None:
            user.avatar_url = request.avatar_url
        await self.db.flush()
        return user

    async def change_password(
        self, user: User, current_password: str, new_password: str
    ) -> None:
        if not verify_password(current_password, user.hashed_password):
            raise UnauthorizedException("Current password is incorrect")
        user.hashed_password = hash_password(new_password)
        user.refresh_token = None
        await self.db.flush()

    async def get_users(
        self, page: int = 1, page_size: int = 20
    ) -> tuple[list[User], int]:
        query = select(User).order_by(User.created_at.desc())
        total = len((await self.db.execute(query)).scalars().all())

        offset = (page - 1) * page_size
        result = await self.db.execute(
            query.offset(offset).limit(page_size)
        )
        users = list(result.scalars().all())
        return users, total

    @staticmethod
    def user_to_response(user: User) -> UserResponse:
        return UserResponse(
            id=user.id,
            email=user.email,
            username=user.username,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
            avatar_url=user.avatar_url,
            department=user.department,
            last_login=user.last_login,
            created_at=user.created_at,
        )
