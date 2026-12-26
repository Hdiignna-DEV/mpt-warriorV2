// Hand-written mirrors of backend/models/schemas.py — keep in sync.
export type Role = "SUPER_ADMIN" | "ADMIN" | "WARRIOR" | "FOUNDER" | "PENDING";
export type SubStatus = "none" | "pending_verification" | "active" | "suspended" | "expired" | "lifetime";

export interface Me {
  id: string; email: string; name: string; role: Role; subscription_status: SubStatus;
  plan_id: string | null; started_at: string | null; expires_at: string | null; member_id: string | null;
  badges: string[]; points: number; tier: string; avatar: string; has_photo: boolean; whatsapp: string | null;
  telegram_linked: boolean; is_member: boolean; is_admin: boolean; created_at: string | null;
}
export interface Plan { id: string; name: string; months: number | null; price: number; highlight: boolean; tagline: string }
export interface BankAccount { id: string; kind: "bank" | "ewallet"; provider: string; number: string; holder: string }
export interface Maintenance { enabled: boolean; message: string }
export interface GroupLinks { whatsapp: string; telegram: string; discord: string }
export interface PublicConfig { plans: Plan[]; banks: BankAccount[]; maintenance: Maintenance; ai_enabled: boolean; qris_url: string | null }
export interface AdminSettings { plans: Plan[]; banks: BankAccount[]; maintenance: Maintenance; group_links: GroupLinks }
export interface Payment {
  id: string; user_id: string; user_name: string; user_email: string; plan_id: string; plan_name: string; amount: number; method: string;
  status: "pending" | "approved" | "rejected"; reason: string | null; note: string | null; created_at: string;
  reviewed_at: string | null; reviewed_by: string | null;
}
export interface QuizQuestion { q: string; options: string[] }
export interface QuizResult { score: number; total: number; passed: boolean; correct: number[]; explanations: string[] }
export interface LessonSummary { id: string; code: string; title: string; order: number; completed: boolean; locked: boolean; free_preview: boolean }
export interface ModuleOut {
  id: string; order: number; title: string; subtitle: string; essay_question: string; lessons: LessonSummary[];
  unlocked: boolean; completed: boolean; essay_status: string | null;
}
export interface Block { type: string; text: string }
export interface LessonOut {
  id: string; module_id: string; code: string; title: string; blocks: Block[]; key_points: string[]; briefing: string;
  quiz: QuizQuestion[]; completed: boolean; next_lesson_id: string | null;
}
export interface Essay {
  id: string; user_id: string; user_name: string; module_id: string; module_title: string; question: string; answer: string;
  ai_score: number | null; ai_feedback: string | null; final_score: number | null; mentor_feedback: string | null;
  status: "ai_graded" | "pending_review" | "reviewed"; created_at: string;
}
export interface TradeIn {
  date: string; pair: string; direction: "BUY" | "SELL"; entry: number; stop_loss: number; take_profit: number | null;
  lot: number; result: "WIN" | "LOSS" | "BE" | "OPEN"; r_multiple: number; pnl: number; emotion_before: string;
  emotion_after: string; followed_plan: boolean; notes: string;
}
export interface Trade extends TradeIn { id: string; user_id: string; created_at: string }
export interface JournalStats {
  total: number; wins: number; losses: number; win_rate: number; total_r: number; avg_r: number; plan_adherence: number;
  top_emotion: string | null;
}
export interface LeaderRow { rank: number; name: string; points: number; tier: string; badges: string[]; avatar: string; is_me: boolean }
export interface Card {
  name: string; member_id: string; level: string; variant: "member" | "mentor" | "founder"; status_label: string;
  started_at: string | null; expires_at: string | null; lifetime: boolean; badges: string[]; avatar: string;
  has_photo: boolean; verify_url: string;
}
export interface VerifyOut {
  found: boolean; name: string | null; member_id: string | null; level: string | null; started_at: string | null;
  expires_at: string | null; lifetime: boolean; status: "aktif" | "kedaluwarsa" | "tidak_ditemukan";
}
export interface ChatMsg { id: string; role: "user" | "assistant"; content: string; mode: string; has_image: boolean; created_at: string }
export interface CalendarEvent { title: string; country: string; date: string; impact: string; forecast: string; previous: string }
export interface CalendarOut { events: CalendarEvent[]; full: boolean; source: string }
export interface MemberRow {
  id: string; name: string; email: string; whatsapp: string | null; role: Role; subscription_status: SubStatus;
  plan_id: string | null; started_at: string | null; expires_at: string | null; member_id: string | null; badges: string[];
  points: number; disabled: boolean; invite_pending: boolean; created_at: string | null;
}
export interface AdminStats {
  active_members: number; lifetime_members: number; free_accounts: number; pending_payments: number;
  revenue_this_month: number; expiring_soon: MemberRow[]; pending_essays: number;
}
export interface InviteOut { user_id: string; invite_url: string; email_sent: boolean }
export interface TelegramLink { url: string | null; configured: boolean }
export interface MemberLinks { whatsapp: string; telegram: string; discord: string }
export interface OkOut { ok: boolean; message: string }
export interface BlueprintSection { slug: string; title: string; blocks: Block[]; key_points: string[]; briefing: string }
