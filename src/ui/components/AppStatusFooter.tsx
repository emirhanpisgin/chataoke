import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    AlertTriangle,
    LoaderCircleIcon,
    RotateCcwIcon,
} from "lucide-react";
import { useUpdateStatus } from "@/ui/hooks/useUpdateStatus";
import { homeUpdatePresentation } from "@/ui/homeUpdateStatus";

/** Shared app status bar: version on the left, update state on the right. */
export default function AppStatusFooter({
    className,
}: {
    className?: string;
}) {
    const { t } = useTranslation();
    const { status, progress, manifest } = useUpdateStatus();
    const [version, setVersion] = useState("");

    useEffect(() => {
        const bridge =
            typeof window !== "undefined" ? window.electronAPI : undefined;
        if (!bridge) return;
        bridge
            .getAppVersion?.()
            .then(setVersion)
            .catch(() => setVersion(""));
    }, []);

    const presentation = homeUpdatePresentation(status, progress, manifest);
    const updateStatus = presentation.version
        ? `${t(presentation.key)} · v${presentation.version}`
        : t(presentation.key, { percent: presentation.percent });

    let updateIcon = null;
    if (presentation.icon === "spin") {
        updateIcon = (
            <LoaderCircleIcon className="studio-home-spin" aria-hidden="true" />
        );
    } else if (presentation.icon === "available") {
        updateIcon = <RotateCcwIcon aria-hidden="true" />;
    } else if (presentation.icon === "error") {
        updateIcon = <AlertTriangle aria-hidden="true" />;
    }

    return (
        <footer
            className={["studio-home-footer", className]
                .filter(Boolean)
                .join(" ")}
        >
            <span>v{version || "—"}</span>
            <span
                className="studio-home-footer-status"
                data-tone={presentation.tone}
                role="status"
                aria-live="polite"
            >
                {updateIcon}
                {updateStatus}
            </span>
        </footer>
    );
}
