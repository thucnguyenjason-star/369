export const gratitudeTarget = 3;
const prefix = 'steps369-gratitude-v1:';

export function readGratitude(content) {
  if (!content?.trim()) return [];
  if (content.startsWith(prefix)) {
    try {
      const lines = JSON.parse(content.slice(prefix.length));
      if (Array.isArray(lines) && lines.every((line) => typeof line === 'string')) return lines;
    } catch {
      // Keep plain-text notes from earlier versions readable.
    }
  }
  return [content];
}

export function writeGratitude(lines) {
  return prefix + JSON.stringify(lines);
}
