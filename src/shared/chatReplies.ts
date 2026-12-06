/**
 * Chat reply text for messages that are produced outside the renderer.
 * These stay separate from the UI translation catalog because they are sent
 * to Kick/Twitch chat and must follow the reply-language setting.
 */

export type ChatReplyLanguage = "en" | "tr";

export type ChatReplyKey =
    | "permissionDenied"
    | "emptyQuery"
    | "spotifyDisconnected"
    | "volumeRange"
    | "volumeFailed"
    | "requestNotFound"
    | "requestUnplayable"
    | "requestQueueRejected"
    | "requestAuthError"
    | "requestProviderError"
    | "requestCancelled"
    | "requestPermission"
    | "requestCooldown"
    | "requestOffline"
    | "requestUnknown";

const MESSAGES: Record<ChatReplyLanguage, Record<ChatReplyKey, string>> = {
    en: {
        permissionDenied: "You don't have permission to request songs.",
        emptyQuery: "Please provide a song name or Spotify URL.",
        spotifyDisconnected:
            "Spotify is not connected. Please connect to Spotify first.",
        volumeRange: "Please enter a volume between 0 and 100.",
        volumeFailed: "Something went wrong, please try again.",
        requestNotFound: "No matching track found.",
        requestUnplayable: "Track is unavailable.",
        requestQueueRejected: "Spotify rejected the queue request.",
        requestAuthError: "Spotify authentication is unavailable.",
        requestProviderError: "Spotify is temporarily unavailable.",
        requestCancelled: "Spotify request was cancelled.",
        requestPermission: "Permission to request songs is unavailable.",
        requestCooldown: "Please wait before requesting another song.",
        requestOffline:
            "Song requests are only accepted while the stream is live.",
        requestUnknown: "Request failed for an unknown reason.",
    },
    tr: {
        permissionDenied: "Şarkı isteği yapma izniniz yok.",
        emptyQuery: "Lütfen bir şarkı adı veya Spotify bağlantısı girin.",
        spotifyDisconnected:
            "Spotify bağlı değil. Lütfen önce Spotify'a bağlanın.",
        volumeRange: "Lütfen 0 ile 100 arasında bir ses seviyesi girin.",
        volumeFailed: "Bir sorun oluştu, lütfen tekrar deneyin.",
        requestNotFound: "Eşleşen parça bulunamadı.",
        requestUnplayable: "Parça kullanılamıyor.",
        requestQueueRejected: "Spotify kuyruk isteğini reddetti.",
        requestAuthError: "Spotify kimlik doğrulaması kullanılamıyor.",
        requestProviderError: "Spotify geçici olarak kullanılamıyor.",
        requestCancelled: "Spotify isteği iptal edildi.",
        requestPermission: "Şarkı isteği izni kullanılamıyor.",
        requestCooldown: "Başka bir şarkı istemeden önce lütfen bekleyin.",
        requestOffline:
            "Şarkı istekleri yalnızca yayın canlıyken kabul edilir.",
        requestUnknown: "İstek bilinmeyen bir nedenle başarısız oldu.",
    },
};

export function chatReplyLanguage(value: unknown): ChatReplyLanguage {
    return value === "tr" ? "tr" : "en";
}

export function chatReply(
    key: ChatReplyKey,
    language: ChatReplyLanguage = "en"
): string {
    return MESSAGES[language][key];
}
