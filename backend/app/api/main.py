from fastapi import APIRouter

from app.api.routes import exams, stats, student

api_router = APIRouter()
api_router.include_router(exams.router)
api_router.include_router(stats.router)
api_router.include_router(student.router)
