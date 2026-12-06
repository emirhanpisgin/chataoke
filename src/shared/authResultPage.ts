import type { Response } from "express";

export type AuthResultTone = "success" | "error" | "cancelled";

export interface AuthResultPageOptions {
    tone: AuthResultTone;
    title: string;
    message: string;
    hint: string;
    /** Secondary background wash used to identify the platform. */
    platformGlow?: string;
}

interface ToneStyle {
    accent: string;
    accentSoft: string;
    accentGlow: string;
    accentRing: string;
    markInk: string;
    icon: string;
}

const CHECK_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const CROSS_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
const MINUS_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12h8"/></svg>';

const TONES: Record<AuthResultTone, ToneStyle> = {
    success: {
        accent: "#34d399",
        accentSoft: "#1ed760",
        accentGlow: "rgba(52, 211, 153, 0.16)",
        accentRing: "rgba(52, 211, 153, 0.1)",
        markInk: "#06281c",
        icon: CHECK_ICON,
    },
    error: {
        accent: "#fda4af",
        accentSoft: "#fb7185",
        accentGlow: "rgba(253, 164, 175, 0.14)",
        accentRing: "rgba(253, 164, 175, 0.1)",
        markInk: "#2a0b10",
        icon: CROSS_ICON,
    },
    cancelled: {
        accent: "#fcd34d",
        accentSoft: "#fbbf24",
        accentGlow: "rgba(252, 211, 77, 0.12)",
        accentRing: "rgba(252, 211, 77, 0.1)",
        markInk: "#2a1c05",
        icon: MINUS_ICON,
    },
};

const DEFAULT_PLATFORM_GLOW = "rgba(192, 132, 252, 0.12)";

const HTML_ESCAPES: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

/**
 * Browser-facing result page for OAuth callbacks. Kept standalone and
 * script-free so the local callback origin does not need a renderer.
 */
export function renderAuthResultPage(options: AuthResultPageOptions): string {
    const tone = TONES[options.tone];
    const title = escapeHtml(options.title);
    const message = escapeHtml(options.message);
    const hint = escapeHtml(options.hint);
    const platformGlow = options.platformGlow ?? DEFAULT_PLATFORM_GLOW;

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${title} · Chataoke</title>
<style>
    :root {
        color-scheme: dark;
        --accent: ${tone.accent};
        --accent-soft: ${tone.accentSoft};
        --accent-glow: ${tone.accentGlow};
        --accent-ring: ${tone.accentRing};
        --mark-ink: ${tone.markInk};
        --platform-glow: ${platformGlow};
        --ink: #f2f5fa;
        --muted: #aeb9c8;
        --line: rgba(242, 245, 250, 0.1);
    }
    * { box-sizing: border-box; }
    html, body { height: 100%; }
    body {
        margin: 0;
        min-height: 100dvh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px 24px;
        color: var(--ink);
        background:
            radial-gradient(50% 55% at 16% 8%, var(--accent-glow), transparent 70%),
            radial-gradient(45% 50% at 88% 92%, var(--platform-glow), transparent 72%),
            #080a09;
        font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
        -webkit-font-smoothing: antialiased;
    }
    main {
        width: 100%;
        max-width: 520px;
        min-width: 0;
        text-align: center;
    }
    .brand {
        display: inline-block;
        padding-right: 0.06em;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: transparent;
        background: linear-gradient(110deg, #34d399, #c084fc);
        -webkit-background-clip: text;
        background-clip: text;
    }
    .mark {
        width: 76px;
        height: 76px;
        margin: 34px auto 24px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        color: var(--mark-ink);
        background: linear-gradient(145deg, var(--accent-soft), var(--accent));
        box-shadow:
            0 0 0 8px var(--accent-ring),
            0 0 56px var(--accent-glow);
    }
    .mark svg { width: 34px; height: 34px; display: block; }
    h1 {
        margin: 0;
        font-size: clamp(30px, 5.5vw, 42px);
        line-height: 1.05;
        letter-spacing: -0.04em;
        font-weight: 700;
        overflow-wrap: break-word;
        text-wrap: balance;
    }
    .message {
        margin: 14px auto 0;
        max-width: 36ch;
        color: var(--muted);
        font-size: 15px;
        line-height: 1.6;
    }
    .hint {
        margin: 30px auto 0;
        padding-top: 18px;
        max-width: 34ch;
        border-top: 1px solid var(--line);
        color: rgba(242, 245, 250, 0.55);
        font-size: 12px;
        line-height: 1.55;
    }
</style>
</head>
<body>
<main data-tone="${options.tone}">
    <div class="brand">Chataoke</div>
    <div class="mark">${tone.icon}</div>
    <h1>${title}</h1>
    <p class="message">${message}</p>
    <p class="hint">${hint}</p>
</main>
</body>
</html>`;
}

export function sendAuthPage(
    res: Response,
    status: number,
    page: AuthResultPageOptions
): void {
    res.status(status)
        .set("Cache-Control", "no-store")
        .set(
            "Content-Security-Policy",
            "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"
        )
        .set("X-Content-Type-Options", "nosniff")
        .set("Referrer-Policy", "no-referrer")
        .type("html")
        .send(renderAuthResultPage(page));
}
