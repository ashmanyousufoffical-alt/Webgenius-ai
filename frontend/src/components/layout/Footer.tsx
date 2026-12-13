import { Link } from "react-router-dom";

import { Container } from "@/components/ui/Container";
import { IS_STATIC } from "@/static/mode";

import { Logo } from "./Logo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", to: "/#features" },
      { label: "How it works", to: "/#how-it-works" },
      { label: "Templates", to: "/templates" },
    ],
  },
  IS_STATIC
    ? { title: "Your websites", links: [{ label: "Dashboard", to: "/dashboard" }, { label: "Your data", to: "/account" }] }
    : {
        title: "Account",
        links: [
          { label: "Log in", to: "/login" },
          { label: "Register", to: "/register" },
        ],
      },
  {
    title: "Help",
    links: [
      { label: "FAQ", to: "/#faq" },
      { label: "System status", to: "/status" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <Container className="py-12">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-slate-600">
              Describe your website, let local AI draft it, then fine-tune it visually and export
              clean code you own.
            </p>
          </div>
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h3 className="text-sm font-semibold text-slate-900">{c.title}</h3>
              <ul className="mt-4 space-y-2">
                {c.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-slate-600 hover:text-brand-600">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-slate-100 pt-6 text-sm text-slate-500">
          © {new Date().getFullYear()} WebGenius AI. Built with free and open-source tools.
        </p>
      </Container>
    </footer>
  );
}
