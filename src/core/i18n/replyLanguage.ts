import Config from "@/core/config";
import {
    chatReplyLanguage,
    type ChatReplyLanguage,
} from "../../shared/chatReplies";

/**
 * Resolves the language used for chat replies. It follows the same
 * auto-follow rule as the translated config defaults.
 */
export function currentChatReplyLanguage(): ChatReplyLanguage {
    const autoFollow = Config.get("autoFollowLanguageDefaults") !== false;
    const language = autoFollow
        ? Config.get("language")
        : Config.get("defaultsLanguage");
    return chatReplyLanguage(language);
}
