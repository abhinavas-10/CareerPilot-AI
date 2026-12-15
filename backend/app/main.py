from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text

from . import auth, routes
from .database import DB

app = FastAPI(
    title="CareerPilot AI",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)
app.include_router(auth.router, prefix="/api")
app.include_router(routes.router, prefix="/api")


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        # The same-origin client must set a header that cross-site forms cannot send.
        if (
            request.headers.get("X-CareerPilot") != "1"
            or request.headers.get("sec-fetch-site") == "cross-site"
        ):
            return JSONResponse({"detail": "Invalid request origin."}, 403)
        length = request.headers.get("content-length", "0")
        cap = 5 * 1024**2 + 65536 if request.url.path == "/api/resume" else 100000
        if not length.isdecimal() or len(length) > 10 or int(length) > cap:
            return JSONResponse({"detail": "Request too large."}, 413)
        if request.headers.get("transfer-encoding"):
            return JSONResponse({"detail": "Send a fixed-length request."}, 411)
    response = await call_next(request)
    response.headers["Cache-Control"] = (
        "public, max-age=31536000, immutable"
        if request.url.path.startswith("/assets/") and response.status_code == 200
        else "no-store"
    )
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    if request.url.path != "/api/docs":
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; "
            "form-action 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
            "font-src 'self' data: blob:; worker-src 'self' blob:"
        )
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.exception_handler(RequestValidationError)
async def validation(request: Request, exc: RequestValidationError):
    err = exc.errors()[0]
    name = str(err["loc"][-1]) if err["loc"] else "request"
    # Never reflect a password, PDF, or a supplied field name.
    if name not in (
        "email",
        "name",
        "password",
        "description",
        "role",
        "company",
        "interview",
        "applied",
        "score",
        "status",
        "notes",
    ):
        name = "request"
    return JSONResponse(
        {"detail": f"Invalid {name}. Check the format and length."}, 422
    )


@app.get("/api/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
