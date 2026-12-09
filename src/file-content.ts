import { DiffStats, parseStats } from "./diff-stats";

export function getFileCount(): number {
  return getFileElements().length;
}

export function getStatsByPath(): Record<string, DiffStats> {
  const result: Record<string, DiffStats> = {};

  for (const file of getFileElements()) {
    const path = file.getAttribute("data-file-path");

    const stats = [...file.querySelectorAll(".file-header .sr-only")]
      .map((element) => parseStats(element.textContent))
      .find(Boolean);

    if (!path || !stats) {
      continue;
    }

    result[path] = stats;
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

function setFileVisibility(file: HTMLElement, isVisible: boolean) {
  file.style.display = isVisible ? "" : "none";
}
