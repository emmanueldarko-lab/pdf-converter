from fastapi import APIRouter

from app.api.v1 import auth, billing, convert, health, jobs, tools

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(convert.router)
api_router.include_router(tools.router)
api_router.include_router(jobs.router)
api_router.include_router(billing.router)
