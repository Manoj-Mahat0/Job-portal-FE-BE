import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
import secrets
from .routers import admin, candidate, recruiter, jobs, subscriptions, applications, subscription_plans, notifications, shortlist
from .database import engine, Base

# Create tables
Base.metadata.create_all(bind=engine)

# Determine if running in production
IS_PROD = os.getenv("ENV", "dev").lower() == "prod"

# Basic Auth for all endpoints
security = HTTPBasic()
DOCS_USER = os.getenv("DOCS_USER", "admin")
DOCS_PASS = os.getenv("DOCS_PASS", "admin123")

def global_auth(credentials: HTTPBasicCredentials = Depends(security)):
    correct_username = secrets.compare_digest(credentials.username, DOCS_USER)
    correct_password = secrets.compare_digest(credentials.password, DOCS_PASS)
    if not (correct_username and correct_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Basic"},
        )

app = FastAPI(
    title="Job Portal API",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None
)

# Remove /docs and /redoc, use secret slugs instead
@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui_html(credentials: HTTPBasicCredentials = Depends(global_auth)):
    return get_swagger_ui_html(openapi_url=app.openapi_url, title=app.title + " - Docs")

@app.get("/redoc", include_in_schema=False)
async def custom_redoc_html(credentials: HTTPBasicCredentials = Depends(global_auth)):
    return get_redoc_html(openapi_url=app.openapi_url, title=app.title + " - ReDoc")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "*"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for videos and CVs
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include routers
app.include_router(admin.router)
app.include_router(candidate.router)
app.include_router(recruiter.router)
app.include_router(jobs.router)
app.include_router(subscriptions.router)
app.include_router(applications.router)
app.include_router(subscription_plans.router)
app.include_router(notifications.router)
app.include_router(shortlist.router)

@app.get("/")
def root():
    return {"message": "Foreign Language Job Portal API Running"}