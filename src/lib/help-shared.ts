export const HELP_MAX = 500;

export type HelpReply =
  | { kind: "answer"; text: string; sources: { label: string; path: string | null }[] }
  | { kind: "unknown"; reason: "not_found" | "unavailable" | "limit"; message?: string }
  | { kind: "error"; message: string };
