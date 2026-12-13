import { createContext, useContext, type CSSProperties, type MouseEvent, type ReactNode } from "react";

export interface SiteContextValue {
  /** True inside the editor/preview. Shows hints for empty content that a published site would hide. */
  preview: boolean;
  pages: { title: string; slug: string }[];
  currentSlug: string;
  navigate: (slug: string) => void;
}

const SiteContext = createContext<SiteContextValue>({
  preview: false,
  pages: [],
  currentSlug: "home",
  navigate: () => {},
});

export const SiteProvider = SiteContext.Provider;
export const useSite = () => useContext(SiteContext);

/**
 * A link inside a generated site. Internal targets ("page:slug", "#section") are handled in
 * the page; everything else opens normally. Nothing here ever runs a `javascript:` URL: the
 * server rejects those, and anything unrecognised is rendered inert.
 */
export function SiteLink({
  href,
  className,
  style,
  children,
  onClick,
}: {
  href: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  onClick?: () => void;
}) {
  const site = useSite();

  if (href.startsWith("page:")) {
    const slug = href.slice(5);
    return (
      <a
        href={`#${slug}`}
        className={className}
        style={style}
        onClick={(e) => {
          e.preventDefault();
          onClick?.();
          site.navigate(slug);
        }}
      >
        {children}
      </a>
    );
  }

  if (href.startsWith("#")) {
    const id = href.slice(1);
    return (
      <a
        href={href}
        className={className}
        style={style}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          e.preventDefault();
          onClick?.();
          const doc = e.currentTarget.ownerDocument;
          const target = id ? doc.getElementById(id) : null;
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
          else doc.defaultView?.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        {children}
      </a>
    );
  }

  if (/^(https?:|mailto:|tel:)/i.test(href)) {
    return (
      <a href={href} className={className} style={style} target="_blank" rel="noopener noreferrer" onClick={onClick}>
        {children}
      </a>
    );
  }

  // Same-site paths ("/menu") have no meaning inside a preview, so keep them inert.
  return (
    <a href={href} className={className} style={style} onClick={(e) => e.preventDefault()}>
      {children}
    </a>
  );
}
