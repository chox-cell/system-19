import * as core from "@actions/core";
import { loadSystem19Config } from "./config/load-config";
import { getGithubPrContext } from "./github/context";
import { assertCurrentHead, getPullRequestData } from "./github/pull-request";
import { getTestStatus } from "./github/test-checks";
import { postComment } from "./github/comment";
import { createStatusCheck } from "./github/status-check";
import { writeStepSummary } from "./github/summary";
import { exposeArtifactPath } from "./github/artifact";
import { syncDecisionLabel } from "./github/labels";
import { runReview } from "./engine/review-engine";
import { buildReport } from "./engine/report-engine";
import { writeAuditLog } from "./logging/audit-log";

async function main(): Promise<void> {
  try {
    const token = process.env.SYSTEM19_TOKEN || core.getInput("github-token", { required: true });
    const testStatusInput = process.env.SYSTEM19_TEST_STATUS || core.getInput("test-status") || "unknown";
    const mode = process.env.SYSTEM19_MODE || core.getInput("mode");
    if (mode && mode !== "observe" && mode !== "enforce") throw new Error("Invalid mode. Use observe or enforce.");
    const commentMode = process.env.SYSTEM19_COMMENT_MODE || core.getInput("comment-mode") || "pr-comment";

    if (
      testStatusInput !== "pass" &&
      testStatusInput !== "fail" &&
      testStatusInput !== "unknown"
    ) {
      throw new Error("Invalid test-status. Use pass | fail | unknown.");
    }

    const config = loadSystem19Config();
    const prContext = getGithubPrContext();

    const input = await getPullRequestData(token, prContext);
    const requiredChecks = (process.env.SYSTEM19_TEST_CHECKS ?? "").split(/\r?\n/)
      .map(name => name.trim()).filter(Boolean);
    const testStatus = requiredChecks.length
      ? await getTestStatus(token, prContext, requiredChecks)
      : testStatusInput;
    input.testResults = { status: testStatus };
    input.config = config;

    const enforce = mode ? mode === "enforce" : config.strictMode === true;
    const output = runReview(input);
    const blockers = [
      ...(input.incompleteDiff ? ["GitHub did not provide a complete patch for every changed file."] : []),
      ...(testStatus !== "pass" ? ["Passing test results were not supplied for the reviewed head."] : [])
    ];
    if (enforce && blockers.length) {
      output.decision = "BLOCK";
      output.summary = blockers.join(" ");
      output.requiredActions.push(...blockers);
    } else if (input.incompleteDiff) {
      output.summary += " GitHub did not provide a complete patch for every changed file.";
    }
    const report = buildReport(output);

    await assertCurrentHead(token, prContext);
    await createStatusCheck(token, prContext, output.decision, output.summary, enforce);
    await writeStepSummary(output);

    if (commentMode === "pr-comment") {
      await postComment(token, prContext, report);
    } else {
      console.log(report);
    }

    await syncDecisionLabel(token, prContext, output.decision, config);

    const artifactPath = writeAuditLog(
      input.repo,
      input.prNumber,
      prContext.sha,
      input.changedFiles,
      output,
      {
        eventBaseSha: prContext.baseSha,
        mode: enforce ? "enforce" : "observe",
        testStatus,
        testChecks: requiredChecks,
        incompleteDiff: input.incompleteDiff === true
      }
    );

    exposeArtifactPath(artifactPath);

    if (enforce && output.decision !== "APPROVE") {
      core.setFailed(`System-19 enforcement requires APPROVE. Decision: ${output.decision}.`);
      return;
    }

    console.log("System-19 finished successfully.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    core.setFailed(message);
  }
}

void main();
