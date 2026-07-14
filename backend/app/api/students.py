from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, require_teacher
from app.database.session import get_session
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.student import (
    StudentCreate,
    StudentListResponse,
    StudentResponse,
    StudentUpdate,
)
from app.services.student_service import StudentService

router = APIRouter(prefix="/students", tags=["Students"])


@router.post(
    "/",
    response_model=StudentResponse,
    status_code=201,
    summary="Create a new student",
)
async def create_student(
    request: StudentCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = StudentService(db)
    student = await service.create(request)
    return student


@router.get(
    "/",
    response_model=StudentListResponse,
    summary="Get all students with pagination and filters",
)
async def get_students(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    department: Optional[str] = None,
    class_name: Optional[str] = None,
    risk_level: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = StudentService(db)
    students, total, page, page_size, total_pages = await service.get_all(
        page=page,
        page_size=page_size,
        department=department,
        class_name=class_name,
        risk_level=risk_level,
        search=search,
    )
    return StudentListResponse(
        items=students,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/{student_id}",
    response_model=StudentResponse,
    summary="Get student by ID",
)
async def get_student(
    student_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = StudentService(db)
    student = await service.get_by_id(student_id)
    return student


@router.put(
    "/{student_id}",
    response_model=StudentResponse,
    summary="Update student",
)
async def update_student(
    student_id: int,
    request: StudentUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = StudentService(db)
    student = await service.update(student_id, request)
    return student


@router.delete(
    "/{student_id}",
    response_model=MessageResponse,
    summary="Delete student",
)
async def delete_student(
    student_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = StudentService(db)
    await service.delete(student_id)
    return MessageResponse(message="Student deleted successfully")
