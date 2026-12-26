import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from lib.db import client, db, ensure_indexes  # noqa: E402
from lib.reminders import run_reminders  # noqa: E402
from routers import admin, auth, course, member, payments, public  # noqa: E402

logger = logging.getLogger(__name__)


async def reminder_loop():
    """Portable scheduler: checks expiring memberships every 6 hours (no platform cron needed)."""
    while True:
        try:
            await run_reminders()
        except Exception as exc:  # keep the loop alive
            logger.error("reminder loop: %s", exc)
        await asyncio.sleep(6 * 3600)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())
    app.state.reminder_task = asyncio.create_task(reminder_loop())
    yield
    for t in (app.state.index_task, app.state.reminder_task):
        t.cancel()
        with suppress(asyncio.CancelledError):
            await t
    client.close()


app = FastAPI(lifespan=lifespan, title="MPT Warrior v2 API")
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"message": "MPT Warrior v2 API", "motto": "No Plan, No Trade"}


for r in (auth.router, public.router, course.router, payments.router, member.router, admin.router):
    api_router.include_router(r)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')

# Include the router in the main app (keep last)
app.include_router(api_router)
