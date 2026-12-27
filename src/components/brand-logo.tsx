import {
  BRAND,
  BRAND_MARK_SHAPES,
  BRAND_MARK_VIEWBOX,
  BRAND_WORDMARK,
  BRAND_WORDMARK_COLORS,
} from "@/lib/brand";

export { BRAND };

type BrandLogoProps = {
  variant?: "header" | "compact" | "sidebar" | "auth" | "footer" | "adminBar";
  className?: string;
  priority?: boolean;
};

type VariantStyle = {
  wrap: string;
  word: string;
  mark: string;
};

const variantStyle: Record<NonNullable<BrandLogoProps["variant"]>, VariantStyle> = {
  header: {
    wrap: "inline-flex items-center gap-2.5",
    word: "text-[1.65rem] font-bold tracking-tight sm:text-[1.85rem] md:text-[2.1rem]",
    mark: "h-9 w-9 sm:h-10 sm:w-10",
  },
  compact: {
    wrap: "inline-flex items-center gap-2",
    word: "text-xl font-bold tracking-tight sm:text-2xl",
    mark: "h-8 w-8",
  },
  sidebar: {
    wrap:
      "inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 shadow-sm ring-1 ring-black/5",
    word: "text-lg font-bold tracking-tight sm:text-xl",
    mark: "h-7 w-7",
  },
  auth: {
    wrap: "inline-flex items-center gap-3",
    word: "text-3xl font-bold tracking-tight sm:text-4xl",
    mark: "h-11 w-11 sm:h-12 sm:w-12",
  },
  footer: {
    wrap: "inline-flex items-center gap-2",
    word: "text-xl font-bold tracking-tight sm:text-2xl",
    mark: "h-8 w-8",
  },
  adminBar: {
    wrap: "inline-flex items-center gap-1.5",
    word: "text-sm font-bold tracking-tight",
    mark: "h-5 w-5",
  },
};

/** Shared CSS classes for multicolour brand buttons (see globals.css). */
export const BTN_BRAND = "btn-brand";
export const BTN_BRAND_OUTLINE = "btn-brand-outline";

/** Landing hero / band CTAs — content-width on mobile, larger from sm up. */
export const BTN_LANDING_HERO =
  "inline-flex min-h-[48px] w-auto items-center justify-center gap-2 rounded-full px-6 text-base font-semibold sm:min-h-[56px] sm:px-8";

/** Landing-page CTAs — vibrant orange (#FF9500); see globals.css `.btn-forest`. */
export const BTN_FOREST = "btn-forest text-white";
export const BTN_FOREST_OUTLINE = "btn-forest-outline";

/** Gold CTA for the navy home-page hero band; see globals.css `.btn-gold`. */
export const BTN_GOLD = "btn-gold";

/** Inline gradient when a className alone is awkward (e.g. style= props). */
export const BRAND_MIX_GRADIENT =
  "linear-gradient(120deg, #00A09D 0%, #00A3D3 28%, #714B67 62%, #F0A202 100%)";

/**
 * Geometric mark in the Odoo style: overlapping teal / purple / orange shapes
 * that read as a chat bubble + connection (conversation → booking).
 */
function BrandMark({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox={BRAND_MARK_VIEWBOX}
      fill="none"
      role="img"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: BRAND_MARK_SHAPES }}
    />
  );
}

export function BrandLogo({ variant = "header", className = "" }: BrandLogoProps) {
  const styles = variantStyle[variant];
  return (
    <span
      className={`${styles.wrap}${className ? ` ${className}` : ""}`}
      aria-label="Faztino"
    >
      <BrandMark className={styles.mark} />
      <span
        className={`${styles.word} font-[family-name:var(--font-dm-sans)] not-italic`}
        aria-hidden="true"
      >
        {BRAND_WORDMARK.split("").map((char, i) => (
          <span key={i} style={{ color: BRAND_WORDMARK_COLORS[i % BRAND_WORDMARK_COLORS.length] }}>
            {char}
          </span>
        ))}
      </span>
    </span>
  );
}
