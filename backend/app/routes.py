import subprocess
import sys
from datetime import UTC
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, HTTPException, UploadFile
from sqlalchemy import select

from .analysis import analyze, skills
from .auth import Current, limit
from .database import DB, settings
from .models import Application
from .schemas import Analyze, Job, JobView, Progress, Report, Resume, Workspace

router = APIRouter()


def owned(db, user, job_id):
    row = db.scalar(
        select(Application).where(
            Application.id == job_id, Application.owner == user.id
        )
    )
    if not row:
        raise HTTPException(404, "Application not found.")
    return row


def view(row):
    # A database connection may return local-zone timestamps or naive UTC.
    if row.interview and not row.interview.tzinfo:
        return JobView(
            id=row.id,
            **{
                key: (
                    row.interview.replace(tzinfo=UTC)
                    if key == "interview"
                    else getattr(row, key)
                )
                for key in Job.model_fields
            },
        )
    job = JobView.model_validate(row)
    if job.interview:
        job.interview = job.interview.astimezone(UTC)
    return job


@router.get("/workspace", response_model=Workspace)
def workspace(user: Current, db: DB):
    rows = db.scalars(
        select(Application)
        .where(Application.owner == user.id)
        .order_by(Application.applied.desc(), Application.created.desc())
    )
    return Workspace(
        user=user,
        resume=user.resume,
        analysis=user.analysis,
        jobs=[view(r) for r in rows],
        ai_available=bool(settings.groq_api_key.get_secret_value()),
    )


def attributes(data):
    fields = data.model_dump()
    if fields["interview"]:
        fields["interview"] = data.interview.astimezone(UTC)
    return fields


@router.post("/jobs", status_code=201, response_model=JobView)
def add_job(data: Job, user: Current, db: DB):
    row = Application(owner=user.id, **attributes(data))
    db.add(row)
    db.commit()
    return view(row)


@router.put("/jobs/{job_id}", response_model=JobView)
def edit_job(job_id: UUID, data: Job, user: Current, db: DB):
    row = owned(db, user, job_id)
    for name, value in attributes(data).items():
        setattr(row, name, value)
    db.commit()
    return view(row)


@router.delete("/jobs/{job_id}", status_code=204)
def delete_job(job_id: UUID, user: Current, db: DB):
    db.delete(owned(db, user, job_id))
    db.commit()


@router.post("/resume", response_model=Resume)
def upload(file: UploadFile, user: Current, db: DB):
    limit(f"pdf:{user.id}", 8)
    db.commit()  # avoid holding a connection during extraction
    payload = file.file.read(5 * 1024**2 + 1)
    if len(payload) > 5 * 1024**2:
        raise HTTPException(413, "Choose a PDF under 5 MB.")
    if not payload.startswith(b"%PDF-") or file.content_type != "application/pdf":
        raise HTTPException(415, "Choose a valid PDF file.")
    try:
        result = subprocess.run(
            [sys.executable, "-I", str(Path(__file__).with_name("pdf_worker.py"))],
            input=payload,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=10,
            check=True,
            env={"PYTHONUTF8": "1"},
        )
        text = result.stdout.decode("utf8")
    except (subprocess.SubprocessError, ValueError):
        raise HTTPException(
            422,
            "Use a readable PDF with selectable text, up to 12 pages. Scans and password-protected files are unsupported.",
        )
    filename = (
        Path((file.filename or "resume.pdf").replace(chr(92), "/"))
        .name[:160]
        .replace("\x00", "")
    )
    user.resume = Resume(filename=filename, text=text, skills=skills(text)).model_dump()
    user.analysis = None
    db.commit()
    return user.resume


@router.delete("/resume", status_code=204)
def delete_resume(user: Current, db: DB):
    user.resume = None
    user.analysis = None
    db.commit()


@router.post("/analysis", response_model=Report)
def generate(data: Analyze, user: Current, db: DB):
    limit(f"analysis:{user.id}", 10)
    resume = user.resume
    db.commit()  # release the connection during the external request
    report = analyze(data, resume)
    db.refresh(user, with_for_update=True)
    if user.resume != resume:
        raise HTTPException(409, "Your resume changed. Please run the analysis again.")
    user.analysis = report.model_dump(mode="json")
    db.commit()
    return report


@router.put("/analysis/progress", response_model=Report)
def progress(data: Progress, user: Current, db: DB):
    db.refresh(user, with_for_update=True)
    if not user.analysis or str(data.report_id) != user.analysis["id"]:
        raise HTTPException(409, "Your report changed. Refresh the page.")
    if any(i < 0 or i >= len(user.analysis["roadmap"]) for i in data.completed):
        raise HTTPException(422, "Choose an existing step.")
    user.analysis = {**user.analysis, "completed": sorted(set(data.completed))}
    db.commit()
    return user.analysis


@router.delete("/analysis", status_code=204)
def clear_report(user: Current, db: DB):
    user.analysis = None
    db.commit()
