from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Literal
from uuid import UUID

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictBool,
    StrictInt,
    StringConstraints,
    field_validator,
    model_validator,
)


def clean(maximum, minimum=1):
    return Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=minimum,
            max_length=maximum,
            pattern=r"^[^\x00]*$",
        ),
    ]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)


class Login(Input):
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("password")
    @classmethod
    def passphrase(cls, value):
        if not value.strip():
            raise ValueError("Password cannot be blank")
        return value


class Register(Login):
    name: clean(60)


class Profile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    email: str


class Job(Input):
    company: clean(100)
    role: clean(120)
    status: Literal["Applied", "Screening", "Interview", "Offer", "Rejected"]
    applied: date
    interview: AwareDatetime | None = None
    notes: clean(3000, 0) = ""
    score: StrictInt | None = Field(default=None, ge=0, le=100)

    @field_validator("applied", "interview", mode="before")
    @classmethod
    def only_iso(cls, value):
        if value is not None and not isinstance(value, (str, date)):
            raise ValueError("Use an ISO date")
        return value

    @model_validator(mode="after")
    def valid_dates(self):
        today = datetime.now(UTC).date()
        if self.applied < date(1970, 1, 1) or self.applied > today + timedelta(days=1):
            raise ValueError("Enter the date you applied")
        if self.interview:
            if self.status != "Interview":
                raise ValueError("Schedule a time only for the Interview stage")
            if self.interview.date() < self.applied - timedelta(days=1):
                raise ValueError("Interview cannot precede the application")
        return self


class JobView(Job):
    id: UUID


class Analyze(Input):
    role: clean(120)
    company: clean(100, 0) = ""
    description: clean(12000, 30)
    use_ai: StrictBool = False


class Question(Input):
    question: clean(500, 10)
    hint: clean(800, 10)


class Step(Input):
    title: clean(120)
    task: clean(700, 10)


class Coaching(Input):
    questions: list[Question] = Field(min_length=3, max_length=8)
    roadmap: list[Step] = Field(min_length=2, max_length=6)


class Report(Coaching):
    id: UUID
    role: str
    company: str
    description: str
    matched: list[str]
    missing: list[str]
    score: int | None
    source: Literal["local", "groq", "fallback"]
    completed: list[int] = Field(default_factory=list)


class Progress(Input):
    report_id: UUID
    completed: list[StrictInt] = Field(max_length=6)


class Resume(Input):
    filename: str
    text: str
    skills: list[str]


class Workspace(Input):
    user: Profile
    resume: Resume | None
    analysis: Report | None
    jobs: list[JobView]
    ai_available: bool
