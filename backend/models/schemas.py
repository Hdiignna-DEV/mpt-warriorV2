"""Pydantic v2 models — mirrored by hand in frontend/src/lib/types.ts. Change both in the same edit."""
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field

Role = Literal["SUPER_ADMIN", "ADMIN", "WARRIOR", "FOUNDER", "PENDING"]
SubStatus = Literal["none", "pending_verification", "active", "suspended", "expired", "lifetime"]


class Me(BaseModel):
    id: str
    email: str
    name: str
    role: Role
    subscription_status: SubStatus
    plan_id: Optional[str] = None
    started_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    member_id: Optional[str] = None
    badges: list[str] = []
    points: int = 0
    tier: str = "Recruit"
    avatar: str = "senang"
    has_photo: bool = False
    whatsapp: Optional[str] = None
    telegram_linked: bool = False
    is_member: bool = False
    is_admin: bool = False
    created_at: Optional[datetime] = None


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    whatsapp: Optional[str] = Field(default=None, max_length=20)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class EmailIn(BaseModel):
    email: EmailStr


class TokenPasswordIn(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)


class ProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    whatsapp: Optional[str] = Field(default=None, max_length=20)
    avatar: Optional[str] = Field(default=None, max_length=20)


class PasswordChange(BaseModel):
    old_password: str
    new_password: str = Field(min_length=8, max_length=128)


class Plan(BaseModel):
    id: str
    name: str
    months: Optional[int] = None  # None = lifetime
    price: int
    highlight: bool = False
    tagline: str = ""


class BankAccount(BaseModel):
    id: str
    kind: Literal["bank", "ewallet"]
    provider: str
    number: str
    holder: str


class Maintenance(BaseModel):
    enabled: bool = False
    message: str = "Website sedang dalam perawatan. Kembali sebentar lagi, Warrior."


class GroupLinks(BaseModel):
    whatsapp: str = ""
    telegram: str = ""
    discord: str = ""


class PublicConfig(BaseModel):
    plans: list[Plan]
    banks: list[BankAccount]
    maintenance: Maintenance
    ai_enabled: bool
    qris_url: Optional[str] = None


class SettingsIn(BaseModel):
    plans: list[Plan]
    banks: list[BankAccount]
    maintenance: Maintenance
    group_links: GroupLinks


class AdminSettings(SettingsIn):
    pass


class Payment(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    plan_id: str
    plan_name: str
    amount: int
    method: str = "transfer"
    status: Literal["pending", "approved", "rejected"]
    reason: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None


class RejectIn(BaseModel):
    reason: str = Field(min_length=3, max_length=300)


class QuizQuestion(BaseModel):
    q: str
    options: list[str]


class QuizSubmit(BaseModel):
    answers: list[int]


class QuizResult(BaseModel):
    score: int
    total: int
    passed: bool
    correct: list[int]
    explanations: list[str] = []


class LessonSummary(BaseModel):
    id: str
    code: str
    title: str
    order: int
    completed: bool = False
    locked: bool = False
    free_preview: bool = False


class ModuleOut(BaseModel):
    id: str
    order: int
    title: str
    subtitle: str
    essay_question: str
    lessons: list[LessonSummary]
    unlocked: bool
    completed: bool
    essay_status: Optional[str] = None


class Block(BaseModel):
    type: str
    text: str


class LessonOut(BaseModel):
    id: str
    module_id: str
    code: str
    title: str
    blocks: list[Block]
    key_points: list[str]
    briefing: str
    quiz: list[QuizQuestion]
    completed: bool
    next_lesson_id: Optional[str] = None


class EssayIn(BaseModel):
    answer: str = Field(min_length=30, max_length=6000)


class Essay(BaseModel):
    id: str
    user_id: str
    user_name: str
    module_id: str
    module_title: str
    question: str
    answer: str
    ai_score: Optional[int] = None
    ai_feedback: Optional[str] = None
    final_score: Optional[int] = None
    mentor_feedback: Optional[str] = None
    status: Literal["ai_graded", "pending_review", "reviewed"]
    created_at: datetime


class EssayReview(BaseModel):
    final_score: int = Field(ge=0, le=100)
    mentor_feedback: str = Field(default="", max_length=2000)


class TradeIn(BaseModel):
    date: str
    pair: str = Field(min_length=2, max_length=20)
    direction: Literal["BUY", "SELL"]
    entry: float
    stop_loss: float
    take_profit: Optional[float] = None
    lot: float = Field(gt=0)
    result: Literal["WIN", "LOSS", "BE", "OPEN"]
    r_multiple: float = 0
    pnl: float = 0
    emotion_before: str = "Tenang"
    emotion_after: str = "Tenang"
    followed_plan: bool = True
    notes: str = Field(default="", max_length=2000)


class Trade(TradeIn):
    id: str
    user_id: str
    created_at: datetime


class JournalStats(BaseModel):
    total: int
    wins: int
    losses: int
    win_rate: float
    total_r: float
    avg_r: float
    plan_adherence: float
    top_emotion: Optional[str] = None


class LeaderRow(BaseModel):
    rank: int
    name: str
    points: int
    tier: str
    badges: list[str]
    avatar: str
    is_me: bool = False


class Card(BaseModel):
    name: str
    member_id: str
    level: str
    variant: Literal["member", "mentor", "founder"]
    status_label: str
    started_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    lifetime: bool
    badges: list[str]
    avatar: str
    has_photo: bool
    verify_url: str


class VerifyOut(BaseModel):
    found: bool
    name: Optional[str] = None
    member_id: Optional[str] = None
    level: Optional[str] = None
    started_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    lifetime: bool = False
    status: Literal["aktif", "kedaluwarsa", "tidak_ditemukan"]


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    mode: Literal["chat", "chart", "psikologi"] = "chat"
    image_data_url: Optional[str] = None


class ChatMsg(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    mode: str
    has_image: bool = False
    created_at: datetime


class CalendarEvent(BaseModel):
    title: str
    country: str
    date: str
    impact: str
    forecast: str = ""
    previous: str = ""


class CalendarOut(BaseModel):
    events: list[CalendarEvent]
    full: bool
    source: str


class MemberRow(BaseModel):
    id: str
    name: str
    email: str
    whatsapp: Optional[str] = None
    role: Role
    subscription_status: SubStatus
    plan_id: Optional[str] = None
    started_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    member_id: Optional[str] = None
    badges: list[str]
    points: int
    disabled: bool = False
    invite_pending: bool = False
    created_at: Optional[datetime] = None


class MemberAction(BaseModel):
    action: Literal["extend", "suspend", "activate", "deactivate", "set_role", "set_lifetime"]
    months: Optional[int] = Field(default=None, ge=1, le=60)
    role: Optional[Role] = None


class BadgeIn(BaseModel):
    badge: str = Field(min_length=2, max_length=40)


class InviteIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    plan_id: str = "lifetime"
    founding_member: bool = True


class InviteOut(BaseModel):
    user_id: str
    invite_url: str
    email_sent: bool


class AdminStats(BaseModel):
    active_members: int
    lifetime_members: int
    free_accounts: int
    pending_payments: int
    revenue_this_month: int
    expiring_soon: list[MemberRow]
    pending_essays: int


class TelegramLink(BaseModel):
    url: Optional[str] = None
    configured: bool


class MemberLinks(BaseModel):
    whatsapp: str
    telegram: str
    discord: str


class OkOut(BaseModel):
    ok: bool = True
    message: str = ""
