import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
    ArrowRight,
    Check,
    Clipboard,
    ExternalLink,
    KeyRound,
    LockKeyhole,
    MessageSquare,
    Music2,
    Radio,
    Sparkles,
    X,
} from "lucide-react";
import { Button, IconButton } from "@/ui/components/studio";
import CredentialSetupDialog from "@/features/settings/components/sections/CredentialSetupDialog";
import { markCredentialSaved } from "@/features/settings/credentialStatusStore";
import {
    credentialSaveFollowUp,
    getSecretService,
    getSetupGuide,
    type SecretServiceId,
} from "@/features/settings/secretsSave";
import {
    homeConnectionMessageKey,
    type HomeConnectionId,
    type HomeConnectionView,
} from "@/features/home/homeConnections";
import { useHomeConnections } from "@/features/home/useHomeConnections";
import "./onboarding.css";

type Step = 0 | 1 | 2;

const SERVICE_ICONS: Record<HomeConnectionId, typeof Music2> = {
    spotify: Music2,
    kick: Radio,
    twitch: MessageSquare,
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function renderInPortal(node: ReactNode) {
    if (typeof document === "undefined") return node;
    return createPortal(
        node,
        document.querySelector(".studio") ?? document.body
    );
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

function ProviderRow({
    id,
    view,
    onAction,
}: {
    id: HomeConnectionId;
    view: HomeConnectionView;
    onAction: (id: HomeConnectionId, view: HomeConnectionView) => void;
}) {
    const { t } = useTranslation();
    const Icon = SERVICE_ICONS[id];
    const action =
        view.state === "setup"
            ? t("home.connections.actionSetUp")
            : view.state === "connect"
              ? t("home.connections.actionConnect")
              : view.state === "auth-error"
                ? t("home.connections.actionRetry")
                : view.state === "attention"
                  ? t("home.connections.actionReconnect")
                  : view.state === "unavailable"
                    ? t("home.connections.actionRefresh")
                    : view.state === "pending"
                      ? t("home.connections.connecting")
                      : null;
    const name =
        id === "spotify" ? "Spotify" : id === "kick" ? "Kick" : "Twitch";
    return (
        <div className="onboarding-provider" data-provider={id}>
            <span className="onboarding-provider-icon" aria-hidden="true">
                <Icon size={18} />
            </span>
            <span className="onboarding-provider-copy">
                <strong>{name}</strong>
                <span>{t(`home.connections.${id}Role`)}</span>
            </span>
            <span
                className="onboarding-status"
                data-tone={view.tone}
                role="status"
                aria-live="polite"
            >
                {t(homeConnectionMessageKey(view))}
            </span>
            {action && (
                <Button
                    variant={view.state === "setup" ? "primary" : "secondary"}
                    size="small"
                    disabled={view.state === "pending"}
                    onClick={() => onAction(id, view)}
                >
                    {action}
                </Button>
            )}
        </div>
    );
}

function Feature({
    icon,
    title,
    copy,
}: {
    icon: ReactNode;
    title: string;
    copy: string;
}) {
    return (
        <article className="onboarding-feature">
            <span className="onboarding-feature-icon" aria-hidden="true">
                {icon}
            </span>
            <h3>{title}</h3>
            <p>{copy}</p>
        </article>
    );
}

export default function OnboardingDialog({ onClose }: { onClose: () => void }) {
    const { t } = useTranslation();
    const [step, setStep] = useState<Step>(0);
    const [config, setConfig] = useState<Record<string, unknown>>({});
    const [setupService, setSetupService] = useState<SecretServiceId | null>(
        null
    );
    const [copied, setCopied] = useState(false);
    const dialogRef = useRef<HTMLElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const previousFocus = useRef<HTMLElement | null>(null);
    const setupOpen = useRef(false);

    const bridge =
        typeof window !== "undefined" ? window.electronAPI : undefined;
    const { views, refreshAll, beginSpotifyAuth } = useHomeConnections(bridge);

    useEffect(() => {
        if (!bridge) return;
        bridge
            .invoke("config:get")
            .then((value) => {
                if (isRecord(value)) setConfig(value);
            })
            .catch(() => {});
    }, [bridge]);

    useEffect(() => {
        setupOpen.current = setupService !== null;
    }, [setupService]);

    useEffect(() => {
        previousFocus.current =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        closeRef.current?.focus();
        const onKeyDown = (event: KeyboardEvent) => {
            if (setupOpen.current) return;
            if (event.key === "Escape") {
                onClose();
                return;
            }
            if (event.key !== "Tab") return;
            const dialog = dialogRef.current;
            if (!dialog) return;
            const focusable = [
                ...dialog.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                ),
            ].filter(
                (element) =>
                    element.offsetParent !== null ||
                    element === document.activeElement
            );
            if (focusable.length === 0) {
                event.preventDefault();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            const previous = previousFocus.current;
            if (
                previous &&
                previous.isConnected &&
                previous.offsetParent !== null
            ) {
                previous.focus();
            }
        };
    }, [onClose]);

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

    const runProviderAction = useCallback(
        (id: HomeConnectionId, view: HomeConnectionView) => {
            if (view.state === "setup") {
                setSetupService(id);
                return;
            }
            if (id === "spotify") {
                if (
                    view.state === "connect" ||
                    view.state === "auth-error" ||
                    view.state === "attention"
                ) {
                    beginSpotifyAuth();
                } else if (view.state === "unavailable") {
                    void refreshAll();
                }
                return;
            }
            if (view.state === "connect" || view.state === "auth-error") {
                bridge?.send(`${id}:auth`);
            } else if (view.state === "attention") {
                if (id === "kick") {
                    void bridge?.invoke("kick:retryChat");
                } else {
                    bridge?.send("twitch:stopListening");
                    void bridge?.invoke("twitch:checkAuth");
                }
            } else if (view.state === "unavailable") {
                void refreshAll();
            }
            refreshSoon();
        },
        [beginSpotifyAuth, bridge, refreshAll, refreshSoon]
    );

    const handleCredentialConnected = (
        serviceId: SecretServiceId,
        clientId: string
    ) => {
        markCredentialSaved(serviceId, clientId);
        const service = getSecretService(serviceId);
        setConfig((current) => ({
            ...current,
            [service.clientIdKey]: clientId,
        }));
        setSetupService(null);
        const { authChannel } = credentialSaveFollowUp(serviceId);
        if (authChannel) bridge?.send(authChannel);
        refreshSoon();
    };

    const spotifyView = views.spotify;
    const spotifyGuide = getSetupGuide("spotify", config);
    const hasSpotifyCredentials =
        config.hasSpotifyClientSecret === true &&
        typeof config.spotifyClientId === "string" &&
        config.spotifyClientId.length > 0;
    const spotifyPrimary =
        spotifyView.state === "setup"
            ? {
                  label: t("onboarding.addCredentials"),
                  action: () => setSetupService("spotify"),
              }
            : spotifyView.state === "connect" ||
                spotifyView.state === "auth-error"
              ? {
                    label: t("onboarding.connectSpotify"),
                    action: beginSpotifyAuth,
                }
              : spotifyView.state === "pending"
                ? {
                      label: t("home.connections.connecting"),
                      action: null,
                  }
                : {
                      label: t("onboarding.checkConnection"),
                      action: () => {
                          void refreshAll();
                      },
                  };

    const stepTitle =
        step === 0
            ? t("onboarding.welcomeTitle")
            : step === 1
              ? t("onboarding.spotifyHeading")
              : t("onboarding.chatHeading");

    const setupMode =
        setupService &&
        config[
            `has${setupService.charAt(0).toUpperCase()}${setupService.slice(
                1
            )}ClientSecret`
        ] === true
            ? "replace"
            : "setup";

    return renderInPortal(
        <div
            className="onboarding-overlay"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                ref={dialogRef}
                className="onboarding-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="onboarding-title"
            >
                <header className="onboarding-head">
                    <div className="onboarding-brand">
                        <span className="onboarding-mark" aria-hidden="true">
                            <Sparkles size={20} />
                        </span>
                        <div>
                            <span className="onboarding-kicker">CHATAOKE</span>
                            <strong className="onboarding-brand-name">
                                {t("onboarding.welcomeTitle")}
                            </strong>
                        </div>
                    </div>
                    <IconButton
                        ref={closeRef}
                        variant="ghost"
                        label={t("onboarding.close")}
                        onClick={onClose}
                    >
                        <X size={16} />
                    </IconButton>
                </header>

                <ol
                    className="onboarding-steps"
                    aria-label={t("onboarding.stepLabel", {
                        current: step + 1,
                        total: 3,
                    })}
                >
                    {[
                        t("onboarding.stepWelcome"),
                        t("onboarding.stepSpotify"),
                        t("onboarding.stepChat"),
                    ].map((label, index) => (
                        <li
                            key={label}
                            className="onboarding-step"
                            data-active={index === step || undefined}
                            data-done={index < step || undefined}
                            aria-current={index === step ? "step" : undefined}
                        >
                            <span className="onboarding-step-dot">
                                {index < step ? (
                                    <Check size={12} aria-hidden="true" />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            <span>{label}</span>
                        </li>
                    ))}
                </ol>

                <div className="onboarding-body">
                    <h2 id="onboarding-title">{stepTitle}</h2>

                    {step === 0 && (
                        <>
                            <p className="onboarding-lead">
                                {t("onboarding.welcomeLead")}
                            </p>
                            <div className="onboarding-features">
                                <Feature
                                    icon={<LockKeyhole size={18} />}
                                    title={t("onboarding.localTitle")}
                                    copy={t("onboarding.localCopy")}
                                />
                                <Feature
                                    icon={<Music2 size={18} />}
                                    title={t("onboarding.spotifyTitle")}
                                    copy={t("onboarding.spotifyCopy")}
                                />
                                <Feature
                                    icon={<MessageSquare size={18} />}
                                    title={t("onboarding.chatTitle")}
                                    copy={t("onboarding.chatCopy")}
                                />
                            </div>
                        </>
                    )}

                    {step === 1 && (
                        <>
                            <p className="onboarding-lead">
                                {t("onboarding.spotifyLead")}
                            </p>
                            <ol className="onboarding-checklist">
                                <li>{t("onboarding.spotifyStepCreate")}</li>
                                <li>
                                    {t("onboarding.spotifyStepRedirect")}
                                    <span className="onboarding-code">
                                        <code>{spotifyGuide.redirectUri}</code>
                                        <Button
                                            variant="ghost"
                                            size="small"
                                            onClick={() =>
                                                void copyText(
                                                    spotifyGuide.redirectUri
                                                ).then(() => setCopied(true))
                                            }
                                        >
                                            <Clipboard
                                                size={14}
                                                aria-hidden="true"
                                            />
                                            {copied
                                                ? t("common.copied")
                                                : t("common.copy")}
                                        </Button>
                                    </span>
                                </li>
                                <li>{t("onboarding.spotifyStepPaste")}</li>
                            </ol>
                            <div className="onboarding-actions">
                                <Button
                                    variant="primary"
                                    onClick={() => spotifyPrimary.action?.()}
                                    disabled={!spotifyPrimary.action}
                                >
                                    <KeyRound size={15} aria-hidden="true" />
                                    {spotifyPrimary.label}
                                </Button>
                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        bridge?.openExternal(
                                            spotifyGuide.dashboardUrl
                                        )
                                    }
                                >
                                    <ExternalLink
                                        size={15}
                                        aria-hidden="true"
                                    />
                                    {t("onboarding.openDashboard")}
                                </Button>
                                {hasSpotifyCredentials && (
                                    <Button
                                        variant="ghost"
                                        onClick={() =>
                                            setSetupService("spotify")
                                        }
                                    >
                                        {t("onboarding.replaceCredentials")}
                                    </Button>
                                )}
                            </div>
                            <div className="onboarding-spotify-status">
                                <span
                                    className="onboarding-status"
                                    data-tone={spotifyView.tone}
                                    role="status"
                                    aria-live="polite"
                                >
                                    {t(homeConnectionMessageKey(spotifyView))}
                                </span>
                                <span className="onboarding-hint">
                                    {spotifyView.state === "connected"
                                        ? t("onboarding.spotifyConnected")
                                        : spotifyView.state === "attention"
                                          ? t("onboarding.spotifyNoDevice")
                                          : t("onboarding.spotifyNotConnected")}
                                </span>
                            </div>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <p className="onboarding-lead">
                                {t("onboarding.chatLead")}
                            </p>
                            <div className="onboarding-providers">
                                <ProviderRow
                                    id="kick"
                                    view={views.kick}
                                    onAction={runProviderAction}
                                />
                                <ProviderRow
                                    id="twitch"
                                    view={views.twitch}
                                    onAction={runProviderAction}
                                />
                            </div>
                            <p className="onboarding-hint">
                                {t("onboarding.chatLater")}
                            </p>
                        </>
                    )}
                </div>

                <footer className="onboarding-foot">
                    <div className="onboarding-foot-left">
                        {step > 0 && (
                            <Button
                                variant="ghost"
                                onClick={() =>
                                    setStep(
                                        (current) =>
                                            Math.max(0, current - 1) as Step
                                    )
                                }
                            >
                                {t("common.back")}
                            </Button>
                        )}
                        <Button variant="ghost" onClick={onClose}>
                            {t("onboarding.skip")}
                        </Button>
                    </div>
                    <div className="onboarding-foot-right">
                        {step === 0 ? (
                            <Button
                                variant="primary"
                                onClick={() => setStep(1)}
                            >
                                {t("onboarding.getStarted")}
                                <ArrowRight size={15} aria-hidden="true" />
                            </Button>
                        ) : step === 1 ? (
                            <Button
                                variant="primary"
                                onClick={() => setStep(2)}
                            >
                                {t("common.continue")}
                                <ArrowRight size={15} aria-hidden="true" />
                            </Button>
                        ) : (
                            <Button variant="primary" onClick={onClose}>
                                <Check size={15} aria-hidden="true" />
                                {t("onboarding.finish")}
                            </Button>
                        )}
                    </div>
                </footer>

                {setupService && (
                    <CredentialSetupDialog
                        key={`${setupService}-${setupMode}`}
                        serviceId={setupService}
                        mode={setupMode}
                        initialClientId={
                            typeof config[
                                getSecretService(setupService).clientIdKey
                            ] === "string"
                                ? String(
                                      config[
                                          getSecretService(setupService)
                                              .clientIdKey
                                      ]
                                  )
                                : ""
                        }
                        config={config}
                        {...getSetupGuide(setupService, config)}
                        onClose={() => setSetupService(null)}
                        onConnected={(clientId) => {
                            if (setupService) {
                                handleCredentialConnected(
                                    setupService,
                                    clientId
                                );
                            }
                        }}
                    />
                )}
            </section>
        </div>
    );
}
