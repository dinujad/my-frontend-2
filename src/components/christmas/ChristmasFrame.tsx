import type { ReactNode } from "react";
import styles from "./Christmas.module.css";

/**
 * "festive": full-colour night-sky look for the /christmas-special page.
 * "home": light look in the storefront's white / brand-red palette for the home page.
 */
export type ChristmasVariant = "festive" | "home";

const BULB_COLORS: Record<ChristmasVariant, string[]> = {
  festive: ["#ff2d55", "#ffd60a", "#30d158", "#0a84ff", "#ff9f0a", "#bf5af2"],
  home: ["#FF1F40", "#f5b301", "#16a34a", "#FF1F40", "#f5b301", "#BE0029"],
};
const BULBS = Array.from({ length: 28 }, (_, i) => i);
// Deterministic "random" spread so server and client markup match.
const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 8 + ((i * 7) % 12),
  duration: 7 + ((i * 13) % 9),
  delay: -((i * 11) % 14),
  drift: ((i % 5) - 2) * 14,
}));
const SPARKLES = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 53 + 7) % 100,
  top: (i * 29 + 11) % 100,
  delay: (i * 0.37) % 3,
}));

type Props = {
  title: string;
  subtitle?: string | null;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  headingLevel?: "h1" | "h2";
  variant?: ChristmasVariant;
};

/** Animated Christmas frame: moving border, light string, snow, sparkles and swinging baubles. */
export function ChristmasFrame({
  title,
  subtitle,
  action,
  footer,
  children,
  headingLevel = "h2",
  variant = "festive",
}: Props) {
  const Heading = headingLevel;
  const home = variant === "home";
  const colors = BULB_COLORS[variant];

  return (
    <div className={`${styles.frame} ${home ? styles.frameHome : ""}`}>
      <div className={`${styles.panel} ${home ? styles.panelHome : ""}`}>
        {/* Decorations */}
        <div className={styles.lights} aria-hidden="true">
          {BULBS.map((i) => (
            <span
              key={i}
              className={styles.bulb}
              style={{
                ["--bulb" as string]: colors[i % colors.length],
                ["--d" as string]: `${(i % 6) * 0.25}s`,
                ["--y" as string]: `${Math.round(Math.sin((i / (BULBS.length - 1)) * Math.PI * 6) * 6 + 12)}px`,
              }}
            />
          ))}
        </div>
        <div className={styles.snow} aria-hidden="true">
          {FLAKES.map((f, i) => (
            <span
              key={i}
              className={`${styles.flake} ${home ? styles.flakeHome : ""}`}
              style={{
                left: `${f.left}%`,
                fontSize: `${f.size}px`,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ["--drift" as string]: `${f.drift}px`,
              }}
            >
              ❄
            </span>
          ))}
        </div>
        <div className={styles.sparkles} aria-hidden="true">
          {SPARKLES.map((s, i) => (
            <span
              key={i}
              className={`${styles.sparkle} ${home ? styles.sparkleHome : ""}`}
              style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s` }}
            />
          ))}
        </div>
        <span className={`${styles.ornament} ${styles.ornamentLeft} ${home ? styles.ornamentRed : ""}`} aria-hidden="true" />
        <span className={`${styles.ornament} ${styles.ornamentRight} ${home ? styles.ornamentGold : ""}`} aria-hidden="true" />
        <span className={`${styles.ornament} ${styles.ornamentSmall} ${home ? styles.ornamentSilver : ""}`} aria-hidden="true" />

        {/* Content */}
        <div className="relative z-10 px-4 pb-8 pt-14 sm:px-8 sm:pb-10 sm:pt-16">
          <div className="mb-7 flex flex-col items-center gap-3 text-center">
            <span className={`${styles.eyebrow} ${home ? styles.eyebrowHome : ""}`}>
              <span aria-hidden="true">🎄</span> Season&apos;s Greetings <span aria-hidden="true">🎁</span>
            </span>
            <Heading className={home ? styles.titleHome : styles.title}>{title}</Heading>
            {home && <span className={styles.titleRule} aria-hidden="true" />}
            {subtitle && (
              <p className={`max-w-2xl text-sm sm:text-base ${home ? "text-gray-600" : "text-white/90"}`}>{subtitle}</p>
            )}
          </div>
          {children}
          {action && <div className="mt-8 flex justify-center">{action}</div>}
          {footer}
        </div>
      </div>
    </div>
  );
}
