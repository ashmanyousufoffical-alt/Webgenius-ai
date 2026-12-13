import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import type { ContactSection } from "@/lib/siteSpec";

import { SiteLink, useSite } from "../SiteContext";
import { SectionHeader, SectionShell, Wrap } from "../ui";

export function Contact({ section }: { section: ContactSection }) {
  const { heading, text, email, phone, address, whatsapp } = section.content;
  const { preview } = useSite();
  const v = section.variant;
  const center = section.style.align === "center";
  const waDigits = whatsapp.replace(/\D/g, "");

  const rows = [
    email && { Icon: Mail, label: email, href: `mailto:${email}` },
    phone && { Icon: Phone, label: phone, href: `tel:${phone.replace(/[^\d+]/g, "")}` },
    waDigits && { Icon: MessageCircle, label: `WhatsApp ${whatsapp}`, href: `https://wa.me/${waDigits}` },
    address && { Icon: MapPin, label: address, href: "" },
  ].filter(Boolean) as { Icon: typeof Mail; label: string; href: string }[];

  const list = rows.length ? (
    <ul className={`space-y-3 ${center && v !== "b" ? "inline-block text-left" : ""}`}>
      {rows.map(({ Icon, label, href }, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="wg-primary-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"><Icon className="h-4 w-4" /></span>
          {href ? <SiteLink href={href} className="mt-1.5 break-all hover:underline">{label}</SiteLink> : <span className="mt-1.5">{label}</span>}
        </li>
      ))}
    </ul>
  ) : preview ? (
    <p className="wg-soft-bg rounded-xl p-4 text-sm">
      No contact details yet. Add your email, phone or address so visitors can reach you.
    </p>
  ) : null;

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        {v === "b" ? (
          <div className="wg-soft-bg mx-auto max-w-3xl rounded-3xl p-8 md:p-12">
            <SectionHeader heading={heading} sub={text} center={center} />
            {list}
          </div>
        ) : (
          <div className={v === "a" ? "grid grid-cols-1 gap-10 md:grid-cols-2" : ""}>
            <SectionHeader heading={heading} sub={text} center={center} />
            <div className={v === "a" ? "md:pt-2" : ""}>{list}</div>
          </div>
        )}
      </Wrap>
    </SectionShell>
  );
}
