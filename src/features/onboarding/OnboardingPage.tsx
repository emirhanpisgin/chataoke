import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ComponentType,
    type SVGProps,
} from "react";
import { useTranslation, Trans } from "react-i18next";
import {
    AlertCircle,
    ArrowRight,
    Check,
    Clipboard,
    Info,
    Lock,
    MessageSquare,
} from "lucide-react";
import { Button, Input } from "@/ui/components/studio";
import ExternalLink from "@/ui/components/ExternalLink";
import SpotifyBrandIcon from "@/features/spotify/components/SpotifyBrandIcon";
import KickBrandIcon from "@/features/kick/components/KickBrandIcon";
import TwitchBrandIcon from "@/features/twitch/components/TwitchBrandIcon";
import { markCredentialSaved } from "@/features/settings/credentialStatusStore";
import { connectErrorMessageKey } from "@/features/settings/connectErrorMessage";
import {
    getSecretService,
    getSetupGuide,
    saveServiceSecrets,
} from "@/features/settings/secretsSave";
import {
    homeConnectionMessageKey,
    type HomeConnectionId,
    type HomeConnectionView,
} from "@/features/home/homeConnections";
import { useHomeConnections } from "@/features/home/useHomeConnections";
import OnboardingVisual from "./OnboardingVisual";
import "./onboarding.css";

type Step = 0 | 1 | 2;
type ChatService = "kick" | "twitch";

const STEP_KEYS = [
    "onboarding.stepWelcome",
    "onboarding.stepSpotify",
    "onboarding.stepChat",
] as const;

const SERVICE_ICONS: Record<
    HomeConnectionId,
    ComponentType<SVGProps<SVGSVGElement>>
> = {
    spotify: SpotifyBrandIcon,
    kick: KickBrandIcon,
    twitch: TwitchBrandIcon,
};

const SERVICE_NAMES: Record<HomeConnectionId, string> = {
    spotify: "Spotify",
    kick: "Kick",
    twitch: "Twitch",
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

async function copyText(text: string): Promise<void> {
    try {
        await navigator.clipboard.writeText(text);
        return;
    } catch {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
    }
}

function PlatformButton({
    id,
    view,
    onSelect,
}: {
    id: ChatService;
    view: HomeConnectionView;
    onSelect: (id: ChatService) => void;
}) {
    const { t } = useTranslation();
    const Icon = SERVICE_ICONS[id];
    return (
        <button
            type="button"
            className="onboarding-platform"
            data-platform={id}
            onClick={() => onSelect(id)}
        >
            <span className="onboarding-platform-mark" aria-hidden="true">
                <Icon width={30} height={30} />
            </span>
            <span className="onboarding-platform-go" aria-hidden="true">
                {view.state === "connected" ? (
                    <Check size={15} strokeWidth={2.6} />
                ) : (
                    <ArrowRight size={15} />
                )}
            </span>
            <span className="onboarding-platform-copy">
                <strong>{SERVICE_NAMES[id]}</strong>
            </span>
            {view.state !== "setup" && (
                <span
                    className="onboarding-status onboarding-platform-status"
                    data-tone={view.tone}
                >
                    {t(homeConnectionMessageKey(view))}
                </span>
            )}
        </button>
    );
}

function CredentialStatus({
    state,
    saved,
    error,
    onEdit,
}: {
    state: "idle" | "checking" | "verified" | "error";
    saved: boolean;
    error?: string | null;
    onEdit: () => void;
}) {
    const { t } = useTranslation();

    if (state === "verified") {
        return (
            <div
                className="onboarding-connect-verified"
                role="status"
                aria-live="polite"
            >
                <span
                    className="onboarding-connect-verified-mark"
                    aria-hidden="true"
                >
                    <Check size={14} strokeWidth={2.6} />
                </span>
                <span className="onboarding-connect-verified-label">
                    {t("onboarding.credentialsVerified")}
                </span>
                <button
                    type="button"
                    className="onboarding-connect-edit"
                    onClick={onEdit}
                >
                    {t("onboarding.editCredentials")}
                </button>
            </div>
        );
    }

    if (state === "error" && error) {
        return (
            <div
                className="onboarding-connect-status-card"
                data-tone="error"
                role="alert"
            >
                <AlertCircle size={14} aria-hidden="true" />
                <span>{error}</span>
            </div>
        );
    }

    if (state === "checking") {
        return (
            <div
                className="onboarding-connect-status-card"
                data-tone="checking"
                role="status"
                aria-live="polite"
            >
                <span
                    className="onboarding-connect-status-dot"
                    aria-hidden="true"
                />
                <span>{t("onboarding.checkingCredentials")}</span>
            </div>
        );
    }

    return (
        <div
            className="onboarding-connect-status-card"
            data-tone="info"
            role="status"
            aria-live="polite"
        >
            <Info size={14} aria-hidden="true" />
            <span>
                {saved
                    ? t("onboarding.chatSavedHint")
                    : t("onboarding.credentialsAutoVerify")}
            </span>
        </div>
    );
}

export default function OnboardingPage({ onClose }: { onClose: () => void }) {
    const { t } = useTranslation();
    const [step, setStep] = useState<Step>(0);
    const [skipConfirm, setSkipConfirm] = useState(false);
    const [config, setConfig] = useState<Record<string, unknown>>({});
    const [copied, setCopied] = useState(false);
    const [chatService, setChatService] = useState<ChatService | null>(null);
    const [chatClientId, setChatClientId] = useState("");
    const [chatClientSecret, setChatClientSecret] = useState("");
    const [chatVerify, setChatVerify] = useState<
        "idle" | "checking" | "verified" | "error"
    >("idle");
    const [chatErrorKey, setChatErrorKey] = useState<string | null>(null);
    const chatSecretRef = useRef<HTMLInputElement>(null);
    const lastChatPair = useRef("");
    const chatVerifyRun = useRef(0);
    const [spotifyClientId, setSpotifyClientId] = useState("");
    const [spotifyClientSecret, setSpotifyClientSecret] = useState("");
    const [spotifyVerify, setSpotifyVerify] = useState<
        "idle" | "checking" | "verified" | "error"
    >("idle");
    const [spotifyErrorKey, setSpotifyErrorKey] = useState<string | null>(null);
    const spotifySecretRef = useRef<HTMLInputElement>(null);
    const lastSpotifyPair = useRef("");
    const spotifyVerifyRun = useRef(0);
    const titleRef = useRef<HTMLHeadingElement>(null);

    const bridge =
        typeof window !== "undefined" ? window.electronAPI : undefined;
    const { views, refreshAll, beginSpotifyAuth } = useHomeConnections(bridge);

    useEffect(() => {
        if (!bridge) return;
        bridge
            .invoke("config:get")
            .then((value) => {
                if (isRecord(value)) {
                    setConfig(value);
                    if (typeof value.spotifyClientId === "string") {
                        setSpotifyClientId(value.spotifyClientId);
                    }
                }
            })
            .catch((error) => {
                console.warn("Failed to read onboarding config", error);
            });
    }, [bridge]);

    useEffect(() => {
        setSkipConfirm(false);
    }, [step]);

    useEffect(() => {
        if (!skipConfirm) return;
        const timer = window.setTimeout(() => setSkipConfirm(false), 4000);
        return () => window.clearTimeout(timer);
    }, [skipConfirm]);

    useEffect(() => {
        if (step === 2) return;
        chatVerifyRun.current += 1;
        setChatService(null);
        setChatClientId("");
        setChatClientSecret("");
        setChatVerify("idle");
        setChatErrorKey(null);
    }, [step]);

    useEffect(() => {
        titleRef.current?.focus({ preventScroll: true });
    }, [step, chatService]);

    useEffect(() => {
        if (!copied) return;
        const timer = window.setTimeout(() => setCopied(false), 1500);
        return () => window.clearTimeout(timer);
    }, [copied]);

    const refreshSoon = useCallback(() => {
        void refreshAll();
        window.setTimeout(() => {
            void refreshAll();
        }, 1200);
    }, [refreshAll]);

    const updateSpotifyClientId = (value: string) => {
        spotifyVerifyRun.current += 1;
        setSpotifyClientId(value);
        setSpotifyErrorKey(null);
        setSpotifyVerify("idle");
    };

    const updateSpotifyClientSecret = (value: string) => {
        spotifyVerifyRun.current += 1;
        setSpotifyClientSecret(value);
        setSpotifyErrorKey(null);
        setSpotifyVerify("idle");
    };

    const editSpotifyCredentials = () => {
        spotifyVerifyRun.current += 1;
        lastSpotifyPair.current = "";
        setSpotifyVerify("idle");
        setSpotifyErrorKey(null);
        setSpotifyClientSecret("");
        window.setTimeout(() => spotifySecretRef.current?.focus(), 0);
    };

    useEffect(() => {
        if (step !== 1 || !bridge) return;
        const clientId = spotifyClientId.trim();
        const secret = spotifyClientSecret.trim();
        if (!clientId || !secret) return;
        const pair = `${clientId}\u0000${secret}`;
        if (pair === lastSpotifyPair.current) return;

        const run = ++spotifyVerifyRun.current;

        const timer = window.setTimeout(() => {
            setSpotifyVerify("checking");
            setSpotifyErrorKey(null);
            void saveServiceSecrets(
                "spotify",
                { ...config, spotifyClientId: clientId },
                { spotifyClientSecret: secret },
                bridge
            ).then((result) => {
                if (run !== spotifyVerifyRun.current) return;
                if (!result.ok) {
                    setSpotifyVerify("error");
                    setSpotifyErrorKey(connectErrorMessageKey(result.error));
                    return;
                }
                lastSpotifyPair.current = pair;
                setSpotifyVerify("verified");
                setSpotifyErrorKey(null);
                markCredentialSaved("spotify", clientId);
                setConfig((current) => ({
                    ...current,
                    spotifyClientId: clientId,
                    hasSpotifyClientSecret: true,
                }));
                bridge?.send("spotify:auth");
                refreshSoon();
            });
        }, 800);

        return () => window.clearTimeout(timer);
    }, [
        step,
        bridge,
        spotifyClientId,
        spotifyClientSecret,
        config,
        refreshSoon,
    ]);

    const updateChatClientId = (value: string) => {
        chatVerifyRun.current += 1;
        setChatClientId(value);
        setChatErrorKey(null);
        setChatVerify("idle");
    };

    const updateChatClientSecret = (value: string) => {
        chatVerifyRun.current += 1;
        setChatClientSecret(value);
        setChatErrorKey(null);
        setChatVerify("idle");
    };

    const editChatCredentials = () => {
        chatVerifyRun.current += 1;
        lastChatPair.current = "";
        setChatVerify("idle");
        setChatErrorKey(null);
        setChatClientSecret("");
        window.setTimeout(() => chatSecretRef.current?.focus(), 0);
    };

    const selectChatService = (id: ChatService) => {
        const service = getSecretService(id);
        const savedClientId = config[service.clientIdKey];
        chatVerifyRun.current += 1;
        lastChatPair.current = "";
        setChatService(id);
        setChatClientId(typeof savedClientId === "string" ? savedClientId : "");
        setChatClientSecret("");
        setChatVerify("idle");
        setChatErrorKey(null);
    };

    const clearChatService = () => {
        chatVerifyRun.current += 1;
        lastChatPair.current = "";
        setChatService(null);
        setChatClientId("");
        setChatClientSecret("");
        setChatVerify("idle");
        setChatErrorKey(null);
    };

    const connectSavedChat = () => {
        if (!chatService) return;
        bridge?.send(`${chatService}:auth`);
        refreshSoon();
    };

    const goBack = () => {
        if (step === 2 && chatService) {
            clearChatService();
            return;
        }
        setStep((current) => Math.max(0, current - 1) as Step);
    };

    useEffect(() => {
        if (step !== 2 || !chatService || !bridge) return;
        const service = getSecretService(chatService);
        const clientId = chatClientId.trim();
        const secret = chatClientSecret.trim();
        if (!clientId || !secret) return;
        const pair = `${chatService}\u0000${clientId}\u0000${secret}`;
        if (pair === lastChatPair.current) return;

        const run = ++chatVerifyRun.current;

        const timer = window.setTimeout(() => {
            setChatVerify("checking");
            setChatErrorKey(null);
            void saveServiceSecrets(
                chatService,
                { ...config, [service.clientIdKey]: clientId },
                { [service.clientSecretKey]: secret },
                bridge
            ).then((result) => {
                if (run !== chatVerifyRun.current) return;
                if (!result.ok) {
                    setChatVerify("error");
                    setChatErrorKey(connectErrorMessageKey(result.error));
                    return;
                }
                lastChatPair.current = pair;
                setChatVerify("verified");
                setChatErrorKey(null);
                markCredentialSaved(chatService, clientId);
                setConfig((current) => ({
                    ...current,
                    [service.clientIdKey]: clientId,
                    [`has${chatService === "kick" ? "Kick" : "Twitch"}ClientSecret`]: true,
                }));
                bridge?.send(`${chatService}:auth`);
                refreshSoon();
            });
        }, 800);

        return () => window.clearTimeout(timer);
    }, [
        step,
        chatService,
        bridge,
        chatClientId,
        chatClientSecret,
        config,
        refreshSoon,
    ]);

    const spotifyGuide = getSetupGuide("spotify", config);
    const hasSpotifyCredentials =
        config.hasSpotifyClientSecret === true &&
        typeof config.spotifyClientId === "string" &&
        config.spotifyClientId.length > 0;
    const chatGuide = chatService ? getSetupGuide(chatService, config) : null;
    const hasChatCredentials =
        chatService !== null &&
        config[
            `has${chatService === "kick" ? "Kick" : "Twitch"}ClientSecret`
        ] === true &&
        typeof config[getSecretService(chatService).clientIdKey] === "string" &&
        String(config[getSecretService(chatService).clientIdKey]).length > 0;
    const chatConnectionView = chatService ? views[chatService] : null;
    const canConnectSavedChat =
        hasChatCredentials &&
        chatConnectionView !== null &&
        (chatConnectionView.state === "connect" ||
            chatConnectionView.state === "guest" ||
            chatConnectionView.state === "auth-error");

    const welcomeTitle = t("onboarding.welcomeTitle");
    const brandIndex = welcomeTitle.indexOf("Chataoke");
    const spotifyTitle = t("onboarding.spotifyHeading");
    const spotifyBrandIndex = spotifyTitle.indexOf("Spotify");
    const stepTitle =
        step === 0
            ? welcomeTitle
            : step === 1
              ? spotifyTitle
              : t("onboarding.chatHeading");

    const spotifyReady = hasSpotifyCredentials || spotifyVerify === "verified";
    const chatReady =
        views.kick.state === "connected" || views.twitch.state === "connected";
    const canContinue =
        step === 1 ? spotifyReady : step === 2 ? chatReady : true;

    const goNext = () => {
        if (!canContinue) return;
        if (step === 0) setStep(1);
        else if (step === 1) setStep(2);
        else onClose();
    };

    return (
        <main
            className="onboarding-page"
            aria-labelledby="onboarding-title"
            data-step={step}
        >
            <OnboardingVisual />

            <section className="onboarding-workspace">
                <header className="onboarding-workspace-head">
                    <Button
                        className="onboarding-back"
                        variant="ghost"
                        size="small"
                        disabled={step === 0}
                        onClick={goBack}
                    >
                        {t("common.back")}
                    </Button>
                    <Button
                        className="onboarding-skip-button"
                        variant={skipConfirm ? "secondary" : "ghost"}
                        size="small"
                        onClick={
                            skipConfirm ? onClose : () => setSkipConfirm(true)
                        }
                    >
                        {skipConfirm
                            ? t("onboarding.skipConfirm")
                            : t("onboarding.skip")}
                    </Button>
                </header>

                <div className="onboarding-scroll">
                    <div
                        className={`onboarding-content${
                            step === 2 ? " onboarding-content--chat" : ""
                        }`}
                        key={`${step}:${chatService ?? "picker"}`}
                    >
                        <ol
                            className="onboarding-progress"
                            aria-label={t("onboarding.stepLabel", {
                                current: step + 1,
                                total: 3,
                            })}
                        >
                            {STEP_KEYS.map((key, index) => (
                                <li key={key}>
                                    <button
                                        type="button"
                                        className="onboarding-progress-step"
                                        data-active={
                                            index === step || undefined
                                        }
                                        data-done={index < step || undefined}
                                        aria-current={
                                            index === step ? "step" : undefined
                                        }
                                        aria-label={t(key)}
                                        disabled={index >= step}
                                        onClick={() => setStep(index as Step)}
                                    >
                                        <span
                                            className="onboarding-progress-line"
                                            aria-hidden="true"
                                        />
                                    </button>
                                </li>
                            ))}
                        </ol>
                        <h1
                            id="onboarding-title"
                            ref={titleRef}
                            tabIndex={-1}
                            className="onboarding-title"
                        >
                            {step === 0 && brandIndex >= 0 ? (
                                <>
                                    {welcomeTitle.slice(0, brandIndex)}
                                    <span className="onboarding-title-brand">
                                        Chataoke
                                    </span>
                                    {welcomeTitle.slice(brandIndex + 8)}
                                </>
                            ) : step === 1 && spotifyBrandIndex >= 0 ? (
                                <span className="onboarding-title-spotify-lockup">
                                    <span
                                        className="onboarding-title-brand-mark"
                                        aria-hidden="true"
                                    >
                                        <SpotifyBrandIcon
                                            width={26}
                                            height={26}
                                        />
                                    </span>
                                    <span>
                                        {spotifyTitle.slice(
                                            0,
                                            spotifyBrandIndex
                                        )}
                                        <span className="onboarding-title-spotify">
                                            Spotify
                                        </span>
                                        {spotifyTitle.slice(
                                            spotifyBrandIndex + 7
                                        )}
                                    </span>
                                </span>
                            ) : step === 2 && chatService ? (
                                <span className="onboarding-title-service-lockup">
                                    <span
                                        className="onboarding-title-brand-mark"
                                        data-brand={chatService}
                                        aria-hidden="true"
                                    >
                                        {chatService === "kick" ? (
                                            <KickBrandIcon
                                                width={26}
                                                height={26}
                                            />
                                        ) : (
                                            <TwitchBrandIcon
                                                width={26}
                                                height={26}
                                            />
                                        )}
                                    </span>
                                    <span>
                                        {t(
                                            chatService === "kick"
                                                ? "onboarding.chatKickHeading"
                                                : "onboarding.chatTwitchHeading"
                                        )}
                                    </span>
                                </span>
                            ) : (
                                stepTitle
                            )}
                        </h1>

                        {step === 0 && (
                            <p className="onboarding-lead">
                                {t("onboarding.welcomeLead")}
                            </p>
                        )}

                        {step === 1 && (
                            <div className="onboarding-connect-card">
                                <div className="onboarding-connect-panels">
                                    <div className="onboarding-connect-guide">
                                        <ol className="onboarding-connect-steps">
                                            <li className="onboarding-connect-step">
                                                <span
                                                    className="onboarding-connect-step-mark"
                                                    aria-hidden="true"
                                                >
                                                    1
                                                </span>
                                                <div className="onboarding-connect-step-body">
                                                    <h2>
                                                        {t(
                                                            "onboarding.chatStepCreateTitle"
                                                        )}
                                                    </h2>
                                                    <p>
                                                        <Trans
                                                            i18nKey="onboarding.spotifyStepCreate"
                                                            components={{
                                                                dashboard: (
                                                                    <ExternalLink
                                                                        href={
                                                                            spotifyGuide.dashboardUrl
                                                                        }
                                                                        className="onboarding-inline-link"
                                                                    />
                                                                ),
                                                            }}
                                                        />
                                                    </p>
                                                </div>
                                            </li>
                                            <li className="onboarding-connect-step">
                                                <span
                                                    className="onboarding-connect-step-mark"
                                                    aria-hidden="true"
                                                >
                                                    2
                                                </span>
                                                <div className="onboarding-connect-step-body">
                                                    <h2>
                                                        {t(
                                                            "onboarding.chatStepRedirectTitle"
                                                        )}
                                                    </h2>
                                                    <div className="onboarding-connect-code">
                                                        <code>
                                                            {
                                                                spotifyGuide.redirectUri
                                                            }
                                                        </code>
                                                        <Button
                                                            variant="ghost"
                                                            size="small"
                                                            iconOnly
                                                            aria-label={
                                                                copied
                                                                    ? t(
                                                                          "common.copied"
                                                                      )
                                                                    : t(
                                                                          "common.copy"
                                                                      )
                                                            }
                                                            title={
                                                                copied
                                                                    ? t(
                                                                          "common.copied"
                                                                      )
                                                                    : t(
                                                                          "common.copy"
                                                                      )
                                                            }
                                                            data-copied={
                                                                copied ||
                                                                undefined
                                                            }
                                                            onClick={() =>
                                                                void copyText(
                                                                    spotifyGuide.redirectUri
                                                                ).then(() =>
                                                                    setCopied(
                                                                        true
                                                                    )
                                                                )
                                                            }
                                                        >
                                                            {copied ? (
                                                                <Check
                                                                    size={14}
                                                                    aria-hidden="true"
                                                                />
                                                            ) : (
                                                                <Clipboard
                                                                    size={14}
                                                                    aria-hidden="true"
                                                                />
                                                            )}
                                                        </Button>
                                                    </div>
                                                </div>
                                            </li>
                                            <li className="onboarding-connect-step">
                                                <span
                                                    className="onboarding-connect-step-mark"
                                                    aria-hidden="true"
                                                >
                                                    3
                                                </span>
                                                <div className="onboarding-connect-step-body">
                                                    <h2>
                                                        {t(
                                                            "onboarding.spotifyCopyTitle"
                                                        )}
                                                    </h2>
                                                    <p>
                                                        {t(
                                                            "onboarding.spotifyCopyHint"
                                                        )}
                                                    </p>
                                                </div>
                                            </li>
                                        </ol>
                                    </div>
                                    <div className="onboarding-connect-credentials">
                                        <div className="onboarding-connect-step-body">
                                            <h2>
                                                {t(
                                                    "onboarding.chatStepCredentialsTitle"
                                                )}
                                            </h2>
                                            <div
                                                className="onboarding-connect-fields"
                                                aria-busy={
                                                    spotifyVerify === "checking"
                                                }
                                            >
                                                <Input
                                                    wrapperClassName="onboarding-connect-field"
                                                    label={
                                                        hasSpotifyCredentials ? (
                                                            <span className="onboarding-credential-label">
                                                                {t(
                                                                    "setup.clientId"
                                                                )}
                                                                <span className="onboarding-credential-saved">
                                                                    {t(
                                                                        "onboarding.saved"
                                                                    )}
                                                                </span>
                                                            </span>
                                                        ) : (
                                                            t("setup.clientId")
                                                        )
                                                    }
                                                    type="text"
                                                    value={spotifyClientId}
                                                    onChange={(event) =>
                                                        updateSpotifyClientId(
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder={t(
                                                        "setup.enterSpotifyClientId"
                                                    )}
                                                    maxLength={100}
                                                    autoComplete="off"
                                                    disabled={
                                                        spotifyVerify ===
                                                            "checking" ||
                                                        spotifyVerify ===
                                                            "verified"
                                                    }
                                                    required
                                                />
                                                <Input
                                                    wrapperClassName="onboarding-connect-field"
                                                    ref={spotifySecretRef}
                                                    label={t(
                                                        "setup.clientSecret"
                                                    )}
                                                    type="password"
                                                    value={spotifyClientSecret}
                                                    onChange={(event) =>
                                                        updateSpotifyClientSecret(
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder={t(
                                                        "setup.enterSpotifyClientSecret"
                                                    )}
                                                    maxLength={200}
                                                    autoComplete="off"
                                                    disabled={
                                                        spotifyVerify ===
                                                            "checking" ||
                                                        spotifyVerify ===
                                                            "verified"
                                                    }
                                                    required
                                                />
                                                <CredentialStatus
                                                    state={spotifyVerify}
                                                    saved={
                                                        hasSpotifyCredentials
                                                    }
                                                    error={
                                                        spotifyErrorKey
                                                            ? t(spotifyErrorKey)
                                                            : null
                                                    }
                                                    onEdit={
                                                        editSpotifyCredentials
                                                    }
                                                />
                                                {views.spotify.state ===
                                                    "auth-error" && (
                                                    <button
                                                        type="button"
                                                        className="onboarding-text-action"
                                                        onClick={
                                                            beginSpotifyAuth
                                                        }
                                                    >
                                                        {t(
                                                            "onboarding.retrySpotify"
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {step === 2 && !chatService && (
                            <>
                                <p className="onboarding-lead">
                                    {t("onboarding.chatPickLead")}
                                </p>
                                <div className="onboarding-platform-grid">
                                    <PlatformButton
                                        id="kick"
                                        view={views.kick}
                                        onSelect={selectChatService}
                                    />
                                    <PlatformButton
                                        id="twitch"
                                        view={views.twitch}
                                        onSelect={selectChatService}
                                    />
                                </div>
                                <p className="onboarding-note">
                                    <MessageSquare
                                        size={14}
                                        aria-hidden="true"
                                    />
                                    {t("onboarding.chatLater")}
                                </p>
                            </>
                        )}

                        {step === 2 && chatService && chatGuide && (
                            <>
                                <div className="onboarding-connect-card">
                                    <div className="onboarding-connect-panels">
                                        <div className="onboarding-connect-guide">
                                            <ol className="onboarding-connect-steps">
                                                <li className="onboarding-connect-step">
                                                    <span
                                                        className="onboarding-connect-step-mark"
                                                        aria-hidden="true"
                                                    >
                                                        1
                                                    </span>
                                                    <div className="onboarding-connect-step-body">
                                                        <h2>
                                                            {t(
                                                                "onboarding.chatStepCreateTitle"
                                                            )}
                                                        </h2>
                                                        <p>
                                                            <Trans
                                                                i18nKey="onboarding.chatStepCreate"
                                                                values={{
                                                                    platform:
                                                                        SERVICE_NAMES[
                                                                            chatService
                                                                        ],
                                                                }}
                                                                components={{
                                                                    dashboard: (
                                                                        <ExternalLink
                                                                            href={
                                                                                chatGuide.dashboardUrl
                                                                            }
                                                                            className="onboarding-inline-link"
                                                                        />
                                                                    ),
                                                                }}
                                                            />
                                                        </p>
                                                        <p className="onboarding-connect-hint">
                                                            {t(
                                                                chatService ===
                                                                    "kick"
                                                                    ? "onboarding.chatKickRequirement"
                                                                    : "onboarding.chatTwitchRequirement"
                                                            )}
                                                            <span
                                                                className="onboarding-required-mark"
                                                                aria-hidden="true"
                                                            >
                                                                *
                                                            </span>
                                                        </p>
                                                    </div>
                                                </li>

                                                <li className="onboarding-connect-step">
                                                    <span
                                                        className="onboarding-connect-step-mark"
                                                        aria-hidden="true"
                                                    >
                                                        2
                                                    </span>
                                                    <div className="onboarding-connect-step-body">
                                                        <h2>
                                                            {t(
                                                                "onboarding.chatStepRedirectTitle"
                                                            )}
                                                        </h2>
                                                        <div className="onboarding-connect-code">
                                                            <code>
                                                                {
                                                                    chatGuide.redirectUri
                                                                }
                                                            </code>
                                                            <Button
                                                                variant="ghost"
                                                                size="small"
                                                                iconOnly
                                                                aria-label={
                                                                    copied
                                                                        ? t(
                                                                              "common.copied"
                                                                          )
                                                                        : t(
                                                                              "common.copy"
                                                                          )
                                                                }
                                                                title={
                                                                    copied
                                                                        ? t(
                                                                              "common.copied"
                                                                          )
                                                                        : t(
                                                                              "common.copy"
                                                                          )
                                                                }
                                                                data-copied={
                                                                    copied ||
                                                                    undefined
                                                                }
                                                                onClick={() =>
                                                                    void copyText(
                                                                        chatGuide.redirectUri
                                                                    ).then(() =>
                                                                        setCopied(
                                                                            true
                                                                        )
                                                                    )
                                                                }
                                                            >
                                                                {copied ? (
                                                                    <Check
                                                                        size={
                                                                            14
                                                                        }
                                                                        aria-hidden="true"
                                                                    />
                                                                ) : (
                                                                    <Clipboard
                                                                        size={
                                                                            14
                                                                        }
                                                                        aria-hidden="true"
                                                                    />
                                                                )}
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </li>
                                                <li className="onboarding-connect-step">
                                                    <span
                                                        className="onboarding-connect-step-mark"
                                                        aria-hidden="true"
                                                    >
                                                        3
                                                    </span>
                                                    <div className="onboarding-connect-step-body">
                                                        <h2>
                                                            {t(
                                                                "onboarding.spotifyCopyTitle"
                                                            )}
                                                        </h2>
                                                        <p>
                                                            {t(
                                                                "onboarding.spotifyCopyHint"
                                                            )}
                                                        </p>
                                                    </div>
                                                </li>
                                            </ol>
                                        </div>
                                        <div className="onboarding-connect-credentials">
                                            <div className="onboarding-connect-step-body">
                                                <h2>
                                                    {t(
                                                        "onboarding.chatStepCredentialsTitle"
                                                    )}
                                                </h2>
                                                <div
                                                    className="onboarding-connect-fields"
                                                    aria-busy={
                                                        chatVerify ===
                                                        "checking"
                                                    }
                                                >
                                                    <Input
                                                        wrapperClassName="onboarding-connect-field"
                                                        label={
                                                            hasChatCredentials ? (
                                                                <span className="onboarding-credential-label">
                                                                    {t(
                                                                        "setup.clientId"
                                                                    )}
                                                                    <span className="onboarding-credential-saved">
                                                                        {t(
                                                                            "onboarding.saved"
                                                                        )}
                                                                    </span>
                                                                </span>
                                                            ) : (
                                                                t(
                                                                    "setup.clientId"
                                                                )
                                                            )
                                                        }
                                                        type="text"
                                                        value={chatClientId}
                                                        onChange={(event) =>
                                                            updateChatClientId(
                                                                event.target
                                                                    .value
                                                            )
                                                        }
                                                        placeholder={t(
                                                            `setup.enter${chatService === "kick" ? "Kick" : "Twitch"}ClientId`
                                                        )}
                                                        maxLength={100}
                                                        autoComplete="off"
                                                        disabled={
                                                            chatVerify ===
                                                                "checking" ||
                                                            chatVerify ===
                                                                "verified"
                                                        }
                                                        required
                                                    />
                                                    <Input
                                                        wrapperClassName="onboarding-connect-field"
                                                        ref={chatSecretRef}
                                                        label={t(
                                                            "setup.clientSecret"
                                                        )}
                                                        type="password"
                                                        value={chatClientSecret}
                                                        onChange={(event) =>
                                                            updateChatClientSecret(
                                                                event.target
                                                                    .value
                                                            )
                                                        }
                                                        placeholder={t(
                                                            `setup.enter${chatService === "kick" ? "Kick" : "Twitch"}ClientSecret`
                                                        )}
                                                        maxLength={200}
                                                        autoComplete="off"
                                                        disabled={
                                                            chatVerify ===
                                                                "checking" ||
                                                            chatVerify ===
                                                                "verified"
                                                        }
                                                        required
                                                    />
                                                    <CredentialStatus
                                                        state={chatVerify}
                                                        saved={
                                                            hasChatCredentials
                                                        }
                                                        error={
                                                            chatErrorKey
                                                                ? t(
                                                                      chatErrorKey
                                                                  )
                                                                : null
                                                        }
                                                        onEdit={
                                                            editChatCredentials
                                                        }
                                                    />
                                                    {canConnectSavedChat && (
                                                        <button
                                                            type="button"
                                                            className="onboarding-text-action onboarding-connect-saved-action"
                                                            onClick={
                                                                connectSavedChat
                                                            }
                                                        >
                                                            {t(
                                                                "home.connections.actionConnect"
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {step === 2 ? (
                            <button
                                type="button"
                                className="onboarding-finish"
                                onClick={goNext}
                                disabled={!canContinue}
                            >
                                <span className="onboarding-finish-label">
                                    {t("onboarding.finish")}
                                </span>
                                <span
                                    className="onboarding-finish-mark"
                                    aria-hidden="true"
                                >
                                    {canContinue ? (
                                        <Check size={15} strokeWidth={2.6} />
                                    ) : (
                                        <Lock size={13} />
                                    )}
                                </span>
                            </button>
                        ) : (
                            <Button
                                className="onboarding-cta"
                                variant="primary"
                                onClick={goNext}
                                disabled={!canContinue}
                            >
                                <span className="onboarding-cta-label">
                                    {step === 0
                                        ? t("onboarding.getStarted")
                                        : t("common.continue")}
                                </span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </Button>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}
