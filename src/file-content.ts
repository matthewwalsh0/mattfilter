import { DiffStats } from "./diff-stats";

const STATS_REGEX = /([\d,]+) additions? & ([\d,]+) deletions?/;

export function getFileCount(): number {
  return getFileElements().length;
}

export function getStatsByPath(): Record<string, DiffStats> {
  const result: Record<string, DiffStats> = {};

  for (const file of getFileElements()) {
    const path = file.getAttribute("data-file-path");

    const match = [...file.querySelectorAll(".file-header .sr-only")]
      .map((element) => element.textContent.match(STATS_REGEX))
      .find(Boolean);

    if (!path || !match) {
      continue;
    }

    result[path] = {
      additions: parseNumber(match[1]),
      deletions: parseNumber(match[2]),
    };
  }

  return result;
}

export function hideFiles(paths: string[]) {
  for (const file of getFileElements()) {
    const path = file.getAttribute("data-file-path");
    const isVisible = !paths.includes(path);

    setFileVisibility(file, isVisible);
  }
}

function getFileElements() {
  return [
    ...document.querySelectorAll("copilot-diff-entry"),
  ] as HTMLElement[];
}

function parseNumber(value: string) {
  return parseInt(value.replace(/,/g, ""), 10);
}

function setFileVisibility(file: HTMLElement, isVisible: boolean) {
  file.style.display = isVisible ? "" : "none";
}
