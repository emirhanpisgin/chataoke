import express, { type Response } from "express";
import { BrowserWindow, shell, ipcMain } from "electron";
import {
    generateCodeChallenge,
    generateCodeVerifier,
} from "@/shared/utils/pkce";
import type { Server } from "http";
import Config from "@/core/config";
import { listenToChat } from "@/features/kick/chat/listener";
import { logInfo, logError, logDebug } from "@/core/logging";
import { redactSecrets } from "@/core/logging/utils";
import { kickClient } from "@/features/kick/api/client";
import { sendToWindowIfAlive } from "@/shared/utils/windowSend";
import { loopbackHostForRedirect } from "@/shared/utils/loopbackHost";
import { oauthFlows } from "@/shared/utils/oauthFlowStore";
import { sendAuthPage } from "@/shared/authResultPage";

const redirectUri =
    Config.get("kickRedirectUri") || "http://localhost:8889/callback";
const port = 8889;
const KICK_PLATFORM_GLOW = "rgba(83, 252, 24, 0.10)";

let serverInstance: Server | null = null;
let serverStarting = false;
let authGeneration = 0;

function sendKickPage(
    res: Response,
    status: number,
    tone: "success" | "error" | "cancelled",
    title: string,
    message: string,
    hint: string
): void {
    sendAuthPage(res, status, {
        tone,
        title,
        message,
        hint,
        platformGlow: KICK_PLATFORM_GLOW,
    });
}

function finishKickAuth(generation: number): void {
    if (generation !== authGeneration) return;
    if (serverInstance) {
        serverInstance.close();
        serverInstance = null;
    }
    serverStarting = false;
}

export async function startKickAuthServer(
    window: BrowserWindow
): Promise<void> {
    logDebug("startKickAuthServer called", redactSecrets({ window: !!window }));

    // Prevent multiple server starts
    if (serverInstance || serverStarting) {
        logDebug("Auth server already running or starting, skipping");
        return;
    }

    serverStarting = true;
    authGeneration += 1;
    oauthFlows.cancel("kick");

    const app = express();

    return new Promise((resolve, reject) => {
        app.get("/callback", async (req, res) => {
            const generation = authGeneration;
            const oauthError =
                typeof req.query.error === "string" ? req.query.error : "";
            const flow = oauthFlows.take("kick", req.query.state);

            if (oauthError) {
                const cancelled = oauthError === "access_denied";
                logError(
                    `Kick auth callback returned ${oauthError}`,
                    "kickAuthServer:callback"
                );
                sendKickPage(
                    res,
                    400,
                    cancelled ? "cancelled" : "error",
                    cancelled
                        ? "Kick connection cancelled"
                        : "Kick not connected",
                    cancelled
                        ? "No changes were made."
                        : "Kick returned an error.",
                    cancelled
                        ? "You can close this tab."
                        : "Close this tab and try again from Chataoke."
                );
                sendToWindowIfAlive(window, "kick:authenticationFailed");
                ipcMain.emit("kick:authComplete");
                finishKickAuth(generation);
                return;
            }

            if (
                flow === "missing" ||
                flow === "mismatch" ||
                flow === "expired"
            ) {
                logError(
                    `Kick auth callback rejected: OAuth flow ${flow}`,
                    "kickAuthServer:callback"
                );
                sendKickPage(
                    res,
                    400,
                    "error",
                    "Kick not connected",
                    "The sign-in request was not valid.",
                    "Close this tab and try again from Chataoke."
                );
                sendToWindowIfAlive(window, "kick:authenticationFailed");
                ipcMain.emit("kick:authComplete");
                finishKickAuth(generation);
                return;
            }

            const code =
                typeof req.query.code === "string" ? req.query.code : undefined;
            logDebug("Kick auth callback hit", { hasCode: !!code });

            if (!code) {
                logError(
                    "Missing code parameter in callback",
                    "kickAuthServer:callback"
                );
                sendKickPage(
                    res,
                    400,
                    "error",
                    "Kick not connected",
                    "Kick didn't return an authorization code.",
                    "Close this tab and try again from Chataoke."
                );
                sendToWindowIfAlive(window, "kick:authenticationFailed");
                ipcMain.emit("kick:authComplete");
                finishKickAuth(generation);
                return;
            }

            try {
                const codeVerifier = flow.flow.codeVerifier;
                if (!codeVerifier) {
                    throw new Error("Missing code verifier");
                }

                // Exchange code for tokens using KickClient
                const tokenExchangeSuccess =
                    await kickClient.exchangeCodeForTokens(code, codeVerifier);
                if (!tokenExchangeSuccess) {
                    throw new Error("Failed to exchange code for tokens");
                }

                logInfo("Kick tokens obtained successfully");

                if (generation !== authGeneration) {
                    sendKickPage(
                        res,
                        409,
                        "cancelled",
                        "Kick connection cancelled",
                        "A newer sign-in replaced this attempt.",
                        "You can close this tab."
                    );
                    return;
                }

                // Get user's channels using KickClient
                const channels = await kickClient.getChannels();
                if (!channels || channels.length === 0) {
                    throw new Error("No channels found for user");
                }

                const username = channels[0].slug;

                // Get chatroom using the public API (more reliable than authenticated endpoint)
                // Retry a few times in case of temporary issues
                let chatroomResult = null;
                let retryCount = 0;
                const maxRetries = 3;

                while (!chatroomResult && retryCount < maxRetries) {
                    try {
                        chatroomResult =
                            await kickClient.findChatroom(username);
                        if (chatroomResult) break;
                    } catch (error) {
                        logError(
                            error,
                            `kickAuthServer:findChatroom:attempt${
                                retryCount + 1
                            }`
                        );
                    }

                    retryCount++;
                    if (retryCount < maxRetries) {
                        logDebug(
                            `Retrying chatroom lookup for ${username} (attempt ${
                                retryCount + 1
                            }/${maxRetries})`
                        );
                        await new Promise((resolve) =>
                            setTimeout(resolve, 1000)
                        ); // Wait 1 second before retry
                    }
                }

                if (!chatroomResult) {
                    throw new Error(
                        `Failed to find chatroom for user '${username}' after ${maxRetries} attempts. Please ensure the channel exists and is accessible.`
                    );
                }

                if (generation !== authGeneration) {
                    sendKickPage(
                        res,
                        409,
                        "cancelled",
                        "Kick connection cancelled",
                        "A newer sign-in replaced this attempt.",
                        "You can close this tab."
                    );
                    return;
                }

                Config.set({
                    userId: channels[0].broadcaster_user_id.toString(),
                    username: username,
                    chatroomId: chatroomResult.chatroomId,
                });

                logInfo(
                    "Kick user/channel/chatroom set",
                    redactSecrets({
                        userId: channels[0].broadcaster_user_id,
                        username,
                        chatroomId: chatroomResult.chatroomId,
                    })
                );

                sendKickPage(
                    res,
                    200,
                    "success",
                    "Kick connected",
                    `Signed in as ${username}.`,
                    "You can close this tab and return to Chataoke."
                );
                sendToWindowIfAlive(window, "kick:authenticated", {
                    username,
                });
                // Emit auth completion to main process
                ipcMain.emit("kick:authComplete");
                listenToChat(window);
                // Don't resolve here - server startup Promise already resolved
            } catch (error) {
                logError(error, "kickAuthServer:startKickAuthServer");

                let message = "Chataoke couldn't finish connecting Kick.";
                if (error instanceof Error) {
                    if (error.message.includes("chatroom")) {
                        message =
                            "Kick didn't return a chat room for this channel.";
                    } else if (error.message.includes("channels")) {
                        message = "No Kick channel was found for this account.";
                    } else if (error.message.includes("tokens")) {
                        message =
                            "Chataoke couldn't get an access token from Kick.";
                    } else if (error.message.includes("verifier")) {
                        message = "Chataoke couldn't finish the Kick sign-in.";
                    }
                }

                sendKickPage(
                    res,
                    500,
                    "error",
                    "Kick not connected",
                    message,
                    "Close this tab and try again from Chataoke."
                );
                sendToWindowIfAlive(window, "kick:authenticationFailed");
                // Emit auth completion to main process even on failure
                ipcMain.emit("kick:authComplete");
                // Don't resolve here - server startup Promise already resolved
            } finally {
                finishKickAuth(generation);
            }
        });

        try {
            serverInstance = app.listen(
                port,
                loopbackHostForRedirect(redirectUri),
                () => {
                    logInfo(
                        `Kick Auth server running at http://localhost:${port}`
                    );
                    serverStarting = false; // Server is now running
                    resolve(); // Resolve immediately when server starts, not when auth completes
                }
            );

            serverInstance.on("error", (error: any) => {
                logError(error, "kickAuthServer:serverError");
                serverStarting = false;
                serverInstance = null;
                reject(error);
            });
        } catch (error) {
            logError(error, "kickAuthServer:serverStartup");
            serverStarting = false;
            serverInstance = null;
            reject(error);
        }
    });
}

export function openKickAuthUrl() {
    const codeVerifier = generateCodeVerifier();
    const flow = oauthFlows.begin("kick", { codeVerifier });
    const codeChallenge = generateCodeChallenge(codeVerifier);
    const scopes = "chat:write user:read channel:read channel:rewards:read";

    const kickClientId = Config.get("kickClientId");
    const state = flow.state;

    const url =
        `https://id.kick.com/oauth/authorize?` +
        `response_type=code` +
        `&client_id=${kickClientId}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&scope=${encodeURIComponent(scopes)}` +
        `&state=${state}` +
        `&code_challenge=${codeChallenge}` +
        `&code_challenge_method=S256`;

    shell.openExternal(url);
}

export function stopKickAuthServer(): void {
    oauthFlows.cancel("kick");
    authGeneration += 1;
    if (serverInstance) {
        logInfo("Stopping Kick auth server");
        serverInstance.close();
        serverInstance = null;
    }
    serverStarting = false;
}

// All legacy Config.getKick, Config.setKick, Config.getSecrets usages removed. All config is now flat and type-safe.
