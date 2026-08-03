import Anthropic from "@anthropic-ai/sdk";

// Constructed lazily — see src/lib/stripe.ts for why (avoids breaking the
// build's page-data-collection step before this key is configured).
let _anthropic: Anthropic | null = null;

export function getAnthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }
  if (!_anthropic) {
    _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _anthropic;
}
