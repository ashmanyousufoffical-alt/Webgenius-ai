import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import type { Section, Theme } from "@/lib/siteSpec";

import { SiteProvider } from "./SiteContext";
import { SiteRenderer } from "./SiteRenderer";

interface Props {
  sections: Section[];
  theme: Theme;
  pages?: { title: string; slug: string }[];
  currentSlug?: string;
  onNavigate?: (slug: string) => void;
  title?: string;
  /** Editor mode: clicking a section selects it and links do not navigate. */
  editing?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders a site inside a sandboxed iframe so its layout reacts to the *frame's* width
 * (real responsive behaviour) and its styles can't leak into, or inherit from, the app.
 * The iframe has no `allow-scripts`: generated content can never run code.
 */
export function PreviewFrame({
  sections, theme, pages = [], currentSlug = "home", onNavigate, title = "Website preview", editing = false, selectedId, onSelect,
  className, style,
}: Props) {
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const idsRef = useRef<Set<string>>(new Set());
  idsRef.current = new Set(sections.map((s) => s.id));
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const setup = useCallback((frame: HTMLIFrameElement | null) => {
    if (!frame) return;
    const prepare = () => {
      const doc = frame.contentDocument;
      if (!doc?.body) return;
      doc.head.querySelectorAll("[data-wg-copied]").forEach((n) => n.remove());
      document.head.querySelectorAll('link[rel="stylesheet"], style').forEach((n) => {
        const copy = n.cloneNode(true) as HTMLElement;
        copy.setAttribute("data-wg-copied", "");
        doc.head.appendChild(copy);
      });
      doc.body.style.margin = "0";
      let root = doc.getElementById("wg-root");
      if (!root) {
        root = doc.createElement("div");
        root.id = "wg-root";
        doc.body.appendChild(root);
      }
      setMount(root);
    };
    frame.addEventListener("load", prepare);
    if (frame.contentDocument?.readyState === "complete") prepare();
  }, []);

  useEffect(() => () => setMount(null), []);

  // Editor mode: choose a section by clicking it, and keep the page's own links from firing.
  useEffect(() => {
    if (!editing || !mount) return;
    const doc = mount.ownerDocument;
    const onClick = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      let el = e.target as HTMLElement | null;
      while (el && !(el.id && idsRef.current.has(el.id))) el = el.parentElement;
      if (el) onSelectRef.current?.(el.id);
    };
    doc.addEventListener("click", onClick, true);
    return () => doc.removeEventListener("click", onClick, true);
  }, [editing, mount]);

  useEffect(() => {
    if (!editing || !mount) return;
    const doc = mount.ownerDocument;
    let tag = doc.getElementById("wg-edit-style") as HTMLStyleElement | null;
    if (!tag) {
      tag = doc.createElement("style");
      tag.id = "wg-edit-style";
      doc.head.appendChild(tag);
    }
    const sel = selectedId && /^[a-z0-9_-]+$/.test(selectedId) ? `#${CSS.escape(selectedId)}` : null;
    tag.textContent =
      "#wg-root [id]{cursor:pointer}" +
      "#wg-root section[id]:hover,#wg-root header[id]:hover,#wg-root footer[id]:hover{outline:2px dashed rgba(109,40,217,.55);outline-offset:-2px}" +
      (sel ? `${sel}{outline:3px solid #6d28d9!important;outline-offset:-3px}` : "");
  }, [editing, mount, selectedId]);

  useEffect(() => {
    if (!editing || !mount || !selectedId) return;
    mount.ownerDocument.getElementById(selectedId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [editing, mount, selectedId]);

  return (
    <>
      <iframe
        ref={setup}
        title={title}
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        srcDoc="<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'></head><body></body></html>"
        className={className}
        style={{ border: 0, background: "#fff", ...style }}
      />
      {mount &&
        createPortal(
          <SiteProvider
            value={{ preview: true, pages, currentSlug, navigate: (s) => onNavigate?.(s) }}
          >
            <SiteRenderer sections={sections} theme={theme} />
          </SiteProvider>,
          mount,
        )}
    </>
  );
}
