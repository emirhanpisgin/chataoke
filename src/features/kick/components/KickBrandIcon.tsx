import type { SVGProps } from "react";

/**
 * Official Kick "K" mark from the official Kick brand assets.
 * Source: https://about.kick.com/brand
 * Asset: https://static.kick.com/kick-logo-k.svg
 * Do not modify the shape. Kick green is #53FC18.
 */
export default function KickBrandIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            viewBox="0 0 26 26"
            fill="currentColor"
            focusable="false"
            {...props}
        >
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M1 0H9.76711V5.79452H12.589V2.82193H15.5616V0H24.1781V8.61645H21.3561V11.589H18.3836V14.411H21.3561V17.3836H24.1781V26H15.5616V23.1781H12.589V20.2055H9.76711V26H1V0Z"
            />
        </svg>
    );
}
