import {
  Award, Clock, Heart, Image as ImageIcon, Leaf, Shield, Sparkles, Star, Truck, Users, Zap,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import type { IconName, SectionStyle, SiteLinkData } from "@/lib/siteSpec";

import { SiteLink } from "./SiteContext";

export const ICONS: Record<IconName, LucideIcon> = {
  sparkles: Sparkles, heart: Heart, shield: Shield, zap: Zap, star: Star,
  clock: Clock, leaf: Leaf, truck: Truck, users: Users, award: Award,
};

const PADDING = {
  sm: "py-8 md:py-10",
  md: "py-12 md:py-16",
  lg: "py-16 md:py-28",
} as const;

export function Wrap({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 md:px-8 ${className}`}>{children}</div>;
}

/** The outer element of every section: id (for anchors), padding, alignment and colour overrides. */
export function SectionShell({
  id,
  style,
  as: Tag = "section",
  noPadding = false,
  children,
}: {
  id: string;
  style: SectionStyle;
  as?: "section" | "header" | "footer";
  noPadding?: boolean;
  children: ReactNode;
}) {
  const css: Record<string, string | undefined> = {};
  if (style.background_color) {
    css["--wg-bg"] = style.background_color;
    css.backgroundColor = "var(--wg-bg)";
  }
  if (style.text_color) {
    css["--wg-text"] = style.text_color;
    css.color = "var(--wg-text)";
  }
  return (
    <Tag
      id={id}
      className={`${noPadding ? "" : PADDING[style.padding_y]} ${style.align === "center" ? "text-center" : ""}`}
      style={css as CSSProperties}
    >
      {children}
    </Tag>
  );
}

export function SectionHeader({
  heading,
  sub,
  center,
  level = 2,
}: {
  heading: string;
  sub?: string;
  center: boolean;
  level?: 1 | 2;
}) {
  const H = level === 1 ? "h1" : "h2";
  return (
    <div className={`mb-8 md:mb-10 max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <H className={`font-bold tracking-tight ${level === 1 ? "text-4xl md:text-6xl" : "text-3xl md:text-4xl"}`}>{heading}</H>
      {sub && <p className="wg-muted mt-3 text-lg">{sub}</p>}
    </div>
  );
}

/** Real image when there is a URL, otherwise a soft themed placeholder. */
export function Img({ url, alt = "", className = "" }: { url?: string | null; alt?: string; className?: string }) {
  if (url) {
    return (
      <img
        src={url}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={`flex h-full w-full items-center justify-center ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(135deg, color-mix(in srgb, var(--wg-primary) 12%, var(--wg-bg)), color-mix(in srgb, var(--wg-primary) 38%, var(--wg-bg)))",
      }}
    >
      <ImageIcon className="h-8 w-8 opacity-40" style={{ color: "var(--wg-primary)" }} />
    </div>
  );
}

export function LinkButton({
  link,
  kind = "primary",
}: {
  link: SiteLinkData;
  kind?: "primary" | "outline" | "light" | "ghost-light";
}) {
  return (
    <SiteLink href={link.href} className={`wg-btn wg-btn-${kind}`}>
      {link.label}
    </SiteLink>
  );
}
