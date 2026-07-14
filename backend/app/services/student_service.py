from __future__ import annotations

import math
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.models.student import Student
from app.schemas.student import StudentCreate, StudentUpdate


class StudentService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, request: StudentCreate) -> Student:
        existing = await self.db.execute(
            select(Student).where(
                (Student.student_id == request.student_id)
                | (
                    Student.email == request.email
                    if request.email
                    else False
                )
            )
        )
        if existing.scalar_one_or_none():
            raise ConflictException("Student ID or email already exists")

        student = Student(**request.model_dump())
        self.db.add(student)
        await self.db.flush()
        await self.db.refresh(student)
        return student

    async def get_by_id(self, student_id: int) -> Student:
        result = await self.db.execute(
            select(Student).where(Student.id == student_id)
        )
        student = result.scalar_one_or_none()
        if not student:
            raise NotFoundException("Student", student_id)
        return student

    async def get_by_student_id(self, sid: str) -> Student:
        result = await self.db.execute(
            select(Student).where(Student.student_id == sid)
        )
        student = result.scalar_one_or_none()
        if not student:
            raise NotFoundException("Student", sid)
        return student

    async def update(self, student_id: int, request: StudentUpdate) -> Student:
        student = await self.get_by_id(student_id)
        update_data = request.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(student, key, value)
        await self.db.flush()
        await self.db.refresh(student)
        return student

    async def delete(self, student_id: int) -> None:
        student = await self.get_by_id(student_id)
        await self.db.delete(student)
        await self.db.flush()

    async def get_all(
        self,
        page: int = 1,
        page_size: int = 20,
        department: Optional[str] = None,
        class_name: Optional[str] = None,
        risk_level: Optional[str] = None,
        search: Optional[str] = None,
    ) -> tuple[list[Student], int]:
        query = select(Student).where(Student.is_active == True)

        if department:
            query = query.where(Student.department == department)
        if class_name:
            query = query.where(Student.class_name == class_name)
        if risk_level:
            query = query.where(Student.risk_level == risk_level)
        if search:
            search_term = f"%{search}%"
            query = query.where(
                (Student.first_name.ilike(search_term))
                | (Student.last_name.ilike(search_term))
                | (Student.student_id.ilike(search_term))
            )

        query = query.order_by(Student.last_name.asc(), Student.first_name.asc())

        total_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(total_query)).scalar() or 0

        offset = (page - 1) * page_size
        result = await self.db.execute(query.offset(offset).limit(page_size))
        students = list(result.scalars().all())

        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return students, total, page, page_size, total_pages

    async def update_risk_score(
        self, student_id: int, risk_score: float
    ) -> Student:
        student = await self.get_by_id(student_id)
        student.risk_score = risk_score

        if risk_score >= 75:
            student.risk_level = "critical"
        elif risk_score >= 50:
            student.risk_level = "high"
        elif risk_score >= 25:
            student.risk_level = "medium"
        else:
            student.risk_level = "low"

        await self.db.flush()
        await self.db.refresh(student)
        return student

    async def bulk_create(self, students: list[StudentCreate]) -> list[Student]:
        created = []
        for s in students:
            student = Student(**s.model_dump())
            self.db.add(student)
            created.append(student)
        await self.db.flush()
        return created


