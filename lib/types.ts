import type { AgentId, RoomId } from "./agents";
import type { Brief, Deck, DeckOutline, Idea, PublishPlan, Script, Storyboard, Trends } from "./schemas";

export type AgentState = "idle" | "working" | "waiting" | "error";

export interface AgentStatusRow {
  id: AgentId;
  state: AgentState;
  room: RoomId;
  task: string | null;
  updated_at: string;
}

export interface EventRow {
  id: string;
  agent_id: AgentId | "user" | "system";
  kind: "info" | "done" | "error" | "approval";
  message: string;
  ref_type: "content" | "brainstorm" | "deck" | null;
  ref_id: string | null;
  created_at: string;
}

export type ContentStatus =
  | "researching"
  | "awaiting_pick"
  | "scripting"
  | "awaiting_script"
  | "rendering"
  | "awaiting_final"
  | "ready"
  | "published"
  | "rejected"
  | "failed";

export interface RenderScene {
  voiceover: string;
  on_screen: string;
  seconds: number;
  layout: Storyboard["scenes"][number]["layout"];
  /** Older rows may not have the newer fields — the template treats them as optional. */
  theme?: Storyboard["scenes"][number]["theme"];
  headline: string;
  body?: string;
  items: string[];
  items_b?: string[];
  labels?: string[];
  code: string;
  stat: string;
  accent: string;
  /** Per-scene voice-over, filled by the render worker. */
  audio_url?: string;
  /** Whole-video voice-over track (made in the app); only set on the first scene. */
  track_url?: string;
}

export interface ContentRow {
  id: string;
  status: ContentStatus;
  title: string | null;
  trends: Trends | null;
  ideas: Idea[] | null;
  picked: Idea | null;
  script: Script | null;
  storyboard: Storyboard | null;
  scenes: RenderScene[] | null;
  publish: PublishPlan | null;
  video_url: string | null;
  feedback: string | null;
  error: string | null;
  /** Status the content was in when it failed — retry resumes from here. */
  failed_status: ContentStatus | null;
  created_at: string;
  updated_at: string;
}

export interface RenderJobRow {
  id: string;
  content_id: string;
  status: "queued" | "processing" | "done" | "failed";
  /** Full job sent to the worker, so the worker can resume it after a restart. */
  payload: Record<string, unknown> | null;
  output_url: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrainstormRow {
  id: string;
  title: string;
  idea: string;
  status: "running" | "awaiting_user" | "done" | "failed";
  brief: Brief | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrainstormMessageRow {
  id: string;
  session_id: string;
  author: AgentId | "user";
  /** Structured output of the agent, or { text } for the user. */
  body: Record<string, unknown>;
  created_at: string;
}

export type DeckStatus = "outlining" | "awaiting_outline" | "writing" | "ready" | "failed";

export interface DeckRow {
  id: string;
  kind: "proposal" | "presentasi";
  status: DeckStatus;
  title: string;
  brief: string;
  outline: DeckOutline | null;
  deck: Deck | null;
  feedback: string | null;
  error: string | null;
  /** Status the deck was in when it failed — retry resumes from here. */
  failed_status: DeckStatus | null;
  created_at: string;
  updated_at: string;
}

export interface SettingRow {
  key: string;
  value: unknown;
  updated_at: string;
}

export interface PushSubscriptionRow {
  id: string;
  endpoint: string;
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  user_agent: string | null;
  created_at: string;
}

export interface Tables {
  agent_status: AgentStatusRow;
  events: EventRow;
  contents: ContentRow;
  render_jobs: RenderJobRow;
  brainstorms: BrainstormRow;
  brainstorm_messages: BrainstormMessageRow;
  decks: DeckRow;
  settings: SettingRow;
  push_subscriptions: PushSubscriptionRow;
}
export type TableName = keyof Tables;

export interface OfficeData {
  agents: AgentStatusRow[];
  events: EventRow[];
  approvals: { id: string; href: string; label: string; title: string | null }[];
  stats: { contentToday: number; ready: number; published: number; brainstorms: number };
  config: { ai: string | null; supabase: boolean; worker: boolean; store: "supabase" | "memory" };
}
