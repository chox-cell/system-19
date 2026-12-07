import type { Violation } from "../types/violations";
import type { Decision } from "../types/output";
import type { System19Config } from "../config/types";

/** Evaluates policy and returns the condition that determined the outcome. */
export function explainDecision(
  blessingScore: number,
  violations: Violation[],
  config: System19Config
): { decision: Decision; reason: string } {
  const critical = violations.some((v) => v.severity === "CRITICAL");
  const highCount = violations.filter((v) => v.severity === "HIGH").length;

  if (critical) return { decision: "BLOCK", reason: "A critical policy finding requires blocking this change." };
  if (highCount >= 2) return { decision: "BLOCK", reason: `${highCount} high-severity findings meet the block condition.` };
  if (highCount === 1) return { decision: "REVISE", reason: "One high-severity finding requires revision." };
  if (blessingScore >= config.thresholds.approve) {
    return { decision: "APPROVE", reason: `Blessing Score ${blessingScore} meets the approval threshold of ${config.thresholds.approve}.` };
  }
  if (blessingScore >= config.thresholds.revise) {
    return { decision: "REVISE", reason: `Blessing Score ${blessingScore} is below the approval threshold of ${config.thresholds.approve}.` };
  }
  return { decision: "BLOCK", reason: `Blessing Score ${blessingScore} is below the revision threshold of ${config.thresholds.revise}.` };
}

export function decide(blessingScore: number, violations: Violation[], config: System19Config): Decision {
  return explainDecision(blessingScore, violations, config).decision;
}
