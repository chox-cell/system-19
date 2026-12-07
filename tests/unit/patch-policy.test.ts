import { describe, expect, it } from "vitest";
import { runReview } from "../../src/engine/review-engine";
import type { ReviewInput } from "../../src/types/input";

function review(filePatches: ReviewInput["filePatches"]) {
  return runReview({
    repo: "example/project",
    prNumber: 1,
    diff: "",
    changedFiles: filePatches.map(({ file }) => file),
    filePatches,
    testResults: { status: "pass" }
  });
}

describe("patch evidence", () => {
  it("reports an added private key header by line without exposing patch text", () => {
    const header = "-----BEGIN PRIVATE KEY-----";
    const result = review([{ file: "settings.ts", patch: `@@ -9 +9,2 @@\n unchanged\n+${header}` }]);
    expect(result.decision).toBe("BLOCK");
    expect(result.violations).toContainEqual(expect.objectContaining({ rule: "SEC-01", line: 10 }));
    expect(JSON.stringify(result)).not.toContain(header);
  });

  it("ignores removed credential markers and filenames containing key", () => {
    const result = review([{ file: "keyboard.ts", patch: "-PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n+export {}" }]);
    expect(result.violations.some(({ rule }) => rule === "SEC-01")).toBe(false);
  });

  it("requires a migration change instead of a similarly named file", () => {
    const schema = { file: "prisma/schema.prisma", patch: "+model User { id String @id }" };
    const unrelated = { file: "docs/migration-notes.md", patch: "+migration notes" };
    const migration = { file: "prisma/migrations/001/migration.sql", patch: "+CREATE TABLE users (id INTEGER);" };
    expect(review([schema, unrelated]).violations.some(({ rule }) => rule === "RULE-02")).toBe(true);
    expect(review([schema, migration]).violations.some(({ rule }) => rule === "RULE-02")).toBe(false);
  });
});

it("explains the exact condition that caused a revision", () => {
  const result = review([{ file: "src/utility.ts", patch: "+export const enabled = true;" }]);
  expect(result.decision).toBe("REVISE");
  expect(result.summary).toBe("One high-severity finding requires revision.");
});
