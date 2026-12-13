/** Validation of the generator request: port of GenerationInput in backend/app/schemas/ai.py. */
import { SECTION_TYPES } from "../spec";
import { BUSINESS_TYPES, DESIGN_STYLES, type BusinessType, type DesignStyle } from "./texts";

export interface GenerationInput {
  business_name: string;
  business_type: BusinessType;
  description: string;
  colors: string;
  style: DesignStyle;
  pages: string[];
  sections: string[];
  instructions: string;
}

export class InputError extends Error {
  constructor(public field: string, message: string) {
    super(`${field}: ${message}`);
  }
}

const len = (s: string) => Array.from(s).length;
const rec = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function str(v: unknown, field: string, min: number, max: number, def?: string): string {
  if (v === undefined || v === null) {
    if (def !== undefined) return def;
    throw new InputError(field, "is required");
  }
  if (typeof v !== "string") throw new InputError(field, "must be text");
  const s = v.trim();
  if (len(s) < min) throw new InputError(field, min === 1 ? "cannot be empty" : `needs at least ${min} characters`);
  if (len(s) > max) throw new InputError(field, `is too long (max ${max} characters)`);
  return s;
}

export function parseGenerationInput(raw: unknown): GenerationInput {
  const r = rec(raw);
  const type = r.business_type ?? "business";
  if (!(BUSINESS_TYPES as readonly string[]).includes(type as string)) throw new InputError("business_type", "is not a known type");
  const style = r.style ?? "modern";
  if (!(DESIGN_STYLES as readonly string[]).includes(style as string)) throw new InputError("style", "is not a known style");
  let pages: string[] = ["Home"];
  if (r.pages !== undefined && r.pages !== null) {
    if (!Array.isArray(r.pages) || r.pages.length > 6) throw new InputError("pages", "can have at most 6 entries");
    pages = r.pages.filter((p): p is string => typeof p === "string" && p.trim() !== "").map((p) => Array.from(p.trim()).slice(0, 40).join(""));
    if (!pages.length) pages = ["Home"];
  }
  let sections: string[] = [];
  if (r.sections !== undefined && r.sections !== null) {
    if (!Array.isArray(r.sections) || r.sections.length > 13) throw new InputError("sections", "can have at most 13 entries");
    for (const s of r.sections) {
      if (!(SECTION_TYPES as readonly string[]).includes(s as string)) throw new InputError("sections", "contains an unknown section type");
    }
    sections = r.sections as string[];
  }
  return {
    business_name: str(r.business_name, "business_name", 1, 100),
    business_type: type as BusinessType,
    description: str(r.description, "description", 10, 2000),
    colors: str(r.colors, "colors", 0, 100, ""),
    style: style as DesignStyle,
    pages,
    sections,
    instructions: str(r.instructions, "instructions", 0, 1000, ""),
  };
}
