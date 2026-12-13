import { buildSite } from "./builder";
import type { GenerationInput } from "./input";
import { fallbackDeck } from "./texts";

export { parseGenerationInput, InputError } from "./input";
export type { GenerationInput } from "./input";

/** Sample generator: ready-made text for the business type. It is NOT AI. */
export function generateSample(req: GenerationInput) {
  return buildSite(req, fallbackDeck(req.business_name, req.business_type));
}
