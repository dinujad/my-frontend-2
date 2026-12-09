import type { ReactNode } from "react";
import styles from "./Christmas.module.css";

const BULB_COLORS = ["#ff2d55", "#ffd60a", "#30d158", "#0a84ff", "#ff9f0a", "#bf5af2"];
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
  children: ReactNode;
  headingLevel?: "h1" | "h2";
};

/** Colourful, animated Christmas frame: spinning rainbow border, light string, snow, ornaments. */
export function ChristmasFrame({ title, subtitle, action, children, headingLevel = "h2" }: Props) {
  const Heading = headingLevel;
  return (
    <div className={styles.frame}>
      <div className={styles.panel}>
        {/* Decorations */}
        <div className={styles.lights} aria-hidden="true">
          {BULBS.map((i) => (
            <span
              key={i}
              className={styles.bulb}
              style={{
                ["--bulb" as string]: BULB_COLORS[i % BULB_COLORS.length],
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
              className={styles.flake}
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
            <span key={i} className={styles.sparkle} style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s` }} />
          ))}
        </div>
        <span className={`${styles.ornament} ${styles.ornamentLeft}`} aria-hidden="true" />
        <span className={`${styles.ornament} ${styles.ornamentRight}`} aria-hidden="true" />
        <span className={`${styles.ornament} ${styles.ornamentSmall}`} aria-hidden="true" />

        {/* Content */}
        <div className="relative z-10 px-4 pb-8 pt-14 sm:px-8 sm:pb-10 sm:pt-16">
          <div className="mb-7 flex flex-col items-center gap-3 text-center">
            <span className={styles.eyebrow}>
              <span aria-hidden="true">🎄</span> Season&apos;s Greetings <span aria-hidden="true">🎁</span>
            </span>
            <Heading className={styles.title}>{title}</Heading>
            {subtitle && <p className="max-w-2xl text-sm text-white/90 sm:text-base">{subtitle}</p>}
          </div>
          {children}
          {action && <div className="mt-8 flex justify-center">{action}</div>}
        </div>
      </div>
    </div>
  );
}
