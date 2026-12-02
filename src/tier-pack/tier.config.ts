import type { TierPackConfig } from "../engine/types";
import { round1 } from "./rounds/round1";
import { round2 } from "./rounds/round2";
import { round3 } from "./rounds/round3";
import { round4 } from "./rounds/round4";
import { round5 } from "./rounds/round5";

/**
 * Starter Tier Pack ("Boba Break" example).
 * Teammates: replace this folder's content with your own theme and 5 rounds
 * in your fork, following TIER_PACK_CONTRACT.md.
 */
export const tierPack: TierPackConfig = {
  tierId: "boba-starter",
  tierNumber: 1,
  tierName: "Boba Break (Starter Pack)",
  audienceLabel: "Beginner · HTML & CSS",
  accentColor: "#3d5e34",
  description:
    "Welcome to the starter Tier Pack! Rounds 1–3 ask your team to spot visual bugs at a glance; Rounds 4–5 walk through the 5-step debugging framework with live sandboxed checks.",
  defaultDurationMinutes: 45,
  rounds: [round1, round2, round3, round4, round5],
};
