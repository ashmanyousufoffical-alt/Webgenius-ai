import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export function Logo() {
  return (
    <Link
      to="/"
      className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      aria-label="WebGenius AI home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
        <Sparkles aria-hidden className="h-4 w-4" />
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-900">WebGenius AI</span>
    </Link>
  );
}
