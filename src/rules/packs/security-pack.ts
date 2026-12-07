import type { RulePack } from "./types";
import { changedLines } from "../../parser/patch-lines";

const credential = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bgh[pousr]_[A-Za-z0-9]{36,255}\b|\bgithub_pat_[A-Za-z0-9_]{40,255}\b/;
const credentialAssignment = /\b[a-z_]*(?:api[_-]?key|secret|password|token)[a-z_]*\s*["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i;

export const securityRulePack: RulePack = {
  name: "security",
  description: "Checks added lines for potential credential exposure",
  run(input) {
    return input.filePatches.flatMap(({ file, patch }) => changedLines(patch).flatMap(({ text, line, added }) => {
      if (!added) return [];
      const strongMatch = credential.test(text);
      if (!strongMatch && !credentialAssignment.test(text)) return [];
      return [{
        rule: "SEC-01",
        severity: strongMatch ? "CRITICAL" as const : "LOW" as const,
        file,
        line,
        message: strongMatch ? "Added text matches a credential format." : "Added text resembles a hard-coded credential.",
        suggestedFix: "Verify the value. Remove exposed credentials and rotate them."
      }];
    }));
  }
};
