import type { Violation } from "../types/violations";
import type { FilePatch } from "../types/input";
import type { System19Config } from "../config/types";
import { changedLines } from "../parser/patch-lines";
import { matchesAnyPath } from "../utils/files";

const migrationPath = /(?:^|\/)(?:migrations?|alembic\/versions)\//i;
const schemaChange = /\b(?:create|alter|drop|rename|truncate)\s+(?:table|index|schema|type|view|sequence)\b/i;

export function checkDbWithoutMigration(
  patches: FilePatch[],
  config: System19Config
): Violation[] {
  const hasMigration = patches.some(({ file, patch }) =>
    migrationPath.test(file) && /\.(?:sql|ts|js|py|rb|xml|ya?ml)$/i.test(file) &&
    changedLines(patch).some(change => change.added && /\w/.test(change.text))
  );
  if (hasMigration) return [];

  return patches.flatMap(({ file, patch }) => {
    if (!matchesAnyPath(file, config.dbPaths) || migrationPath.test(file)) return [];
    const change = changedLines(patch).find(({ text }) =>
      /\.prisma$/i.test(file) ? /^\s*\w/.test(text) : schemaChange.test(text)
    );
    if (!change) return [];
    return [{
      rule: "RULE-02",
      severity: "CRITICAL",
      file,
      line: change.line,
      message: "A schema change has no accompanying migration change.",
      suggestedFix: "Add the migration for this schema change."
    }];
  });
}
