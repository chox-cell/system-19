/** Returns changed lines and their position on the corresponding side of a patch. */
export function changedLines(patch: string): { text: string; line?: number; added: boolean }[] {
  const changes: { text: string; line?: number; added: boolean }[] = [];
  let oldLine: number | undefined;
  let newLine: number | undefined;
  for (const text of patch.split(/\r?\n/)) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
    } else if (text.startsWith("+") && !text.startsWith("+++ ")) {
      changes.push({ text: text.slice(1), line: newLine, added: true });
      if (newLine !== undefined) newLine++;
    } else if (text.startsWith("-") && !text.startsWith("--- ")) {
      changes.push({ text: text.slice(1), line: oldLine, added: false });
      if (oldLine !== undefined) oldLine++;
    } else if (text.startsWith(" ")) {
      if (oldLine !== undefined) oldLine++;
      if (newLine !== undefined) newLine++;
    }
  }
  return changes;
}
