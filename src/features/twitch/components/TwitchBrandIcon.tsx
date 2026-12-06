import type { SVGProps } from "react";

/**
 * Official Twitch Glitch mark from the Twitch Brand Package.
 * Source: https://brand.twitch.com/
 * Asset: Twitch Logos / Glitch / White / glitch_flat_white.svg
 * Use white on dark surfaces. Do not modify, stretch, rotate, or add effects.
 */
export default function TwitchBrandIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            viewBox="0 0 2400 2800"
            fill="currentColor"
            focusable="false"
            {...props}
        >
            <path d="M500,0L0,500v1800h600v500l500-500h400l900-900V0H500z M2200,1300l-400,400h-400l-350,350v-350H600V200h1600V1300z" />
            <rect x="1700" y="550" width="200" height="600" />
            <rect x="1150" y="550" width="200" height="600" />
        </svg>
    );
}
