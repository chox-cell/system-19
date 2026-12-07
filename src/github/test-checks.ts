import * as github from "@actions/github";
import type { TestResults } from "../types/input";
import type { GithubPrContext } from "./context";

const githubActionsAppId = 15368;

/** Resolves completed GitHub Actions checks against the PR head commit. */
export async function getTestStatus(
  token: string,
  context: GithubPrContext,
  names: readonly string[]
): Promise<TestResults["status"]> {
  const octokit = github.getOctokit(token);
  const runs = await octokit.paginate(octokit.rest.checks.listForRef, {
    owner: context.owner,
    repo: context.repo,
    ref: context.sha,
    filter: "latest",
    per_page: 100
  });

  let incomplete = false;
  for (const name of names) {
    const matches = runs.filter(run =>
      run.name === name && run.head_sha === context.sha && run.app?.id === githubActionsAppId
    );
    if (matches.some(run => run.status === "completed" && run.conclusion !== "success")) return "fail";
    if (!matches.length || matches.some(run => run.status !== "completed")) incomplete = true;
  }
  return incomplete ? "unknown" : "pass";
}
