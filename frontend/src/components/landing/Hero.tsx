import { IS_STATIC } from "@/static/mode";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

import { SitePreview } from "./SitePreview";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
      <Container className="pb-16 pt-14 sm:pt-20 lg:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-block rounded-full border border-brand-100 bg-white px-4 py-1.5 text-sm font-medium text-brand-700 shadow-sm">
            {IS_STATIC ? "Free, open-source, runs in your browser" : "Free, open-source, runs on local AI"}
          </p>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Build Your Website with AI
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            {IS_STATIC
              ? "Describe the site you want. WebGenius AI drafts ready-made sample pages, you fine-tune everything visually, and export clean HTML or React code that is yours to keep. Everything runs in your browser; nothing is uploaded."
              : "Describe the site you want in plain language. WebGenius AI drafts the pages, you fine-tune everything visually, and export clean HTML or React code that is yours to keep."}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button to={IS_STATIC ? "/dashboard" : "/register"} size="lg" className="w-full sm:w-auto">
              Start Building Free
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Button>
            <Button to="/templates" variant="secondary" size="lg" className="w-full sm:w-auto">
              Explore Templates
            </Button>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-4xl">
          <SitePreview />
        </div>
      </Container>
    </section>
  );
}
