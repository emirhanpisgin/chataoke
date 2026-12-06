import {
    chatReply,
    type ChatReplyLanguage,
    type ChatReplyKey,
} from "./chatReplies";

export type PlaySongFailureReason =
    | "not-found"
    | "unplayable"
    | "queue-rejected"
    | "auth-error"
    | "provider-error"
    | "cancelled";

export type SongRequestFailureReason =
    | PlaySongFailureReason
    | "permission"
    | "cooldown"
    | "empty-query"
    | "offline"
    | "unknown";

export type SongRequestSource = "command" | "reward";

export interface SongInfo {
    title: string;
    artist: string;
    artworkUrl?: string | null;
}

export type PlaySongOutcome =
    | { status: "success"; song: SongInfo }
    | { status: "failure"; reason: PlaySongFailureReason; error: string };

export type SongRequestOutcome =
    | {
          status: "success";
          source: SongRequestSource;
          title: string;
          artist: string;
          message: string;
          manualReconciliationRequired: false;
          platform: "kick" | "twitch";
          requestedBy: string;
      }
    | {
          status: "rejected";
          source: SongRequestSource;
          reason: SongRequestFailureReason;
          message: string;
          manualReconciliationRequired: boolean;
          platform: "kick" | "twitch";
          requestedBy: string;
      };

const FAILURE_KEYS: Record<SongRequestFailureReason, ChatReplyKey> = {
    "not-found": "requestNotFound",
    unplayable: "requestUnplayable",
    "queue-rejected": "requestQueueRejected",
    "auth-error": "requestAuthError",
    "provider-error": "requestProviderError",
    cancelled: "requestCancelled",
    permission: "requestPermission",
    cooldown: "requestCooldown",
    "empty-query": "emptyQuery",
    offline: "requestOffline",
    unknown: "requestUnknown",
};

/** Stable user-facing text; never include provider response bodies. */
export function songRequestErrorMessage(
    reason: SongRequestFailureReason,
    language: ChatReplyLanguage = "en"
): string {
    return chatReply(FAILURE_KEYS[reason], language);
}
