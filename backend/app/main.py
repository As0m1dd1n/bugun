from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from . import config, db, files, sandbox
from .routers import dev, me, reviews, shop, venues
from .seed import seed_if_empty
from .services import i18n


def prepare_data() -> None:
    if not (config.PUBLIC_DEMO and db.engine.dialect.name == "postgresql"):
        seed_if_empty()
        return
    # несколько копий сервера стартуют одновременно — демо-данные заливает только одна
    with db.engine.begin() as lock:
        lock.execute(text("SELECT pg_advisory_xact_lock(2026)"))
        files.init()
        sandbox.prepare()
        seed_if_empty()


@asynccontextmanager
async def lifespan(_: FastAPI):
    prepare_data()
    yield


app = FastAPI(title="Bugun API", lifespan=lifespan)

@app.middleware("http")
async def set_language(request: Request, call_next):
    token = i18n.lang.set("uz" if request.headers.get("x-lang") == "uz" else "ru")
    visitor = db.sandbox_id.set(sandbox.clean_id(request.headers.get("x-demo-id", "")) if config.PUBLIC_DEMO else "")
    try:
        return await call_next(request)
    finally:
        i18n.lang.reset(token)
        db.sandbox_id.reset(visitor)


for r in (me.router, venues.router, reviews.router, shop.router, dev.router):
    app.include_router(r)

config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
if files.enabled():

    @app.get("/uploads/{name:path}", include_in_schema=False)
    def upload(name: str):
        path = files.restore(name)
        if not path:
            raise HTTPException(404, "Not Found")
        return FileResponse(path)

else:
    app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR, check_dir=False), name="uploads")

# Собранный фронтенд (make tunnel) раздаётся тем же сервером — одна ссылка для Telegram
if config.FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=config.FRONTEND_DIST / "assets", check_dir=False), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        return FileResponse(config.FRONTEND_DIST / "index.html")
