import type { CSSProperties } from "react";
import {
    AudioLines,
    Bell,
    Circle,
    Disc3,
    Headphones,
    Heart,
    ListMusic,
    MessageSquare,
    Mic,
    Music2,
    Play,
    Radio,
    Sparkles,
    Star,
    Tv,
    Volume2,
    Zap,
} from "lucide-react";

const SHAPES = [
    { Icon: Music2, x: 7, y: 24, size: 30, delay: "0s", rotate: -18 },
    { Icon: MessageSquare, x: 88, y: 19, size: 26, delay: "-2s", rotate: 22 },
    { Icon: Headphones, x: 5, y: 56, size: 25, delay: "-4s", rotate: 38 },
    { Icon: Sparkles, x: 91, y: 54, size: 22, delay: "-6s", rotate: -32 },
    { Icon: Zap, x: 23, y: 12, size: 19, delay: "-3s", rotate: 12 },
    { Icon: Mic, x: 86, y: 81, size: 26, delay: "-5s", rotate: -25 },
    { Icon: Circle, x: 9, y: 83, size: 18, delay: "-1s", rotate: 8 },
    { Icon: Heart, x: 74, y: 90, size: 17, delay: "-7s", rotate: 40 },
    { Icon: Radio, x: 14, y: 72, size: 24, delay: "-8s", rotate: -42 },
    { Icon: Tv, x: 93, y: 72, size: 24, delay: "-2.5s", rotate: 16 },
    { Icon: Play, x: 84, y: 10, size: 20, delay: "-5.5s", rotate: -8 },
    { Icon: Star, x: 64, y: 12, size: 18, delay: "-1.5s", rotate: 33 },
    { Icon: Volume2, x: 4, y: 39, size: 24, delay: "-6.5s", rotate: 27 },
    { Icon: Disc3, x: 96, y: 36, size: 26, delay: "-3.5s", rotate: -37 },
    { Icon: Bell, x: 30, y: 91, size: 20, delay: "-7.5s", rotate: -14 },
    { Icon: ListMusic, x: 44, y: 89, size: 18, delay: "-4.5s", rotate: 44 },
    { Icon: AudioLines, x: 35, y: 8, size: 20, delay: "-0.5s", rotate: -21 },
];

export default function OnboardingVisual() {
    return (
        <aside className="onboarding-visual" aria-hidden="true">
            <div className="onboarding-shapes">
                {SHAPES.map(({ Icon, x, y, size, delay, rotate }, index) => (
                    <span
                        key={`${x}-${y}-${index}`}
                        style={
                            {
                                "--shape-x": `${x}%`,
                                "--shape-y": `${y}%`,
                                "--shape-delay": delay,
                                "--shape-rotate": `${rotate}deg`,
                            } as CSSProperties
                        }
                    >
                        <Icon
                            size={size}
                            strokeWidth={1.4}
                            aria-hidden="true"
                        />
                    </span>
                ))}
            </div>
        </aside>
    );
}

