import * as github from "@actions/github";
import type { Decision } from "../types/output";
import type { GithubPrContext } from "./context";

function mapDecisionToConclusion(decision: Decision, enforce: boolean): "success" | "neutral" | "failure" {
  if (!enforce) return "neutral";
  if (decision === "APPROVE") return "success";
  return "failure";
}

export async function createStatusCheck(
  token: string,
  prContext: GithubPrContext,
  decision: Decision,
  summary: string,
  enforce: boolean
): Promise<void> {
  const octokit = github.getOctokit(token);

  await octokit.rest.checks.create({
    owner: prContext.owner,
    repo: prContext.repo,
    name: enforce ? "System-19 / enforce" : "System-19 / observe",
    head_sha: prContext.sha,
    status: "completed",
    conclusion: mapDecisionToConclusion(decision, enforce),
    output: {
      title: `System-19: ${decision}`,
      summary
    }
  });
}
