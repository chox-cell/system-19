import * as github from "@actions/github";
import { changedLines } from "../parser/patch-lines";
import type { ReviewInput, FilePatch } from "../types/input";
import type { GithubPrContext } from "./context";

interface PullRequestFile {
  filename: string;
  patch?: string;
  additions: number;
  deletions: number;
}

/** Rejects an event whose head no longer matches the pull request. */
export async function assertCurrentHead(token: string, context: GithubPrContext): Promise<number> {
  const { data } = await github.getOctokit(token).rest.pulls.get({
    owner: context.owner, repo: context.repo, pull_number: context.prNumber
  });
  if (data.head.sha !== context.sha) throw new Error("The pull request head changed. Review the latest event.");
  return data.changed_files;
}

export async function getPullRequestData(
  token: string,
  prContext: GithubPrContext
): Promise<ReviewInput> {
  const octokit = github.getOctokit(token);

  const expectedFiles = await assertCurrentHead(token, prContext);
  const files: PullRequestFile[] = await octokit.paginate(
    octokit.rest.pulls.listFiles,
    {
      owner: prContext.owner,
      repo: prContext.repo,
      pull_number: prContext.prNumber,
      per_page: 100
    }
  );

  await assertCurrentHead(token, prContext);
  const changedFiles = files.map((file) => file.filename);
  const filePatches: FilePatch[] = files.map((file) => ({
    file: file.filename,
    patch: file.patch ?? ""
  }));

  const diff = filePatches
    .map((item) => `FILE: ${item.file}\n${item.patch}`)
    .join("\n\n");

  const incompleteDiff = files.length !== expectedFiles || files.some(file => {
    if (!file.patch) return true;
    const lines = changedLines(file.patch);
    const additions = lines.filter(line => line.added).length;
    return additions !== file.additions || lines.length - additions !== file.deletions;
  });

  return {
    repo: `${prContext.owner}/${prContext.repo}`,
    prNumber: prContext.prNumber,
    diff,
    incompleteDiff,
    changedFiles,
    filePatches
  };
}
