import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { IS_STATIC } from "@/static/mode";

const faqs = [
  {
    q: "Is WebGenius AI really free?",
    a: "Yes. It is built on free and open-source tools and does not require a paid AI API key or a paid domain during development.",
  },
  {
    q: "Which AI does it use?",
    a: IS_STATIC
      ? "This online edition uses a clearly labelled sample generator: ready-made text for your business type, not real AI. To use real local AI, run WebGenius AI on your own computer with Ollama (see the README)."
      : "It connects to a local Ollama install, starting with the Qwen 2.5 1.5B model. A clearly labelled mock provider is available for testing when Ollama is not running.",
  },
  {
    q: "Does the AI write arbitrary code?",
    a: "No. The AI returns a structured JSON description that is validated and rendered with an approved set of components.",
  },
  {
    q: "Can I use the website outside WebGenius AI?",
    a: "Yes. You can export a standalone HTML/CSS/JS site or a React project as a ZIP file, including a README with setup steps.",
  },
  {
    q: "Do I need to know how to code?",
    a: "No. Everything in the editor is point-and-click. Code export is there if you want to go further.",
  },
];

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-16 py-20">
      <Container>
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        <div className="mx-auto mt-12 max-w-3xl divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm">
          {faqs.map((f, i) => {
            const open = openIndex === i;
            return (
              <div key={f.q}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-panel-${i}`}
                    id={`faq-button-${i}`}
                    onClick={() => setOpenIndex(open ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
                  >
                    {f.q}
                    <ChevronDown
                      aria-hidden
                      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                </h3>
                <div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-button-${i}`}
                  hidden={!open}
                  className="px-5 pb-5 text-slate-600"
                >
                  {f.a}
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
