import { FILE_TYPES, FILE_TYPE_LABELS, FileType, getFileType } from "./file-types";

const ATTRIBUTE_SIGNATURE = "data-mattfilter-signature";
const ATTRIBUTE_SUMMARY = "data-mattfilter-summary";
const STATS_REGEX = /([\d,]+) additions? & ([\d,]+) deletions?/;

export type DiffStats = {
  additions: number;
  deletions: number;
};

export type DiffStatsByType = Record<FileType, DiffStats>;

export function getStatsByType(
  paths: string[],
  statsByPath: Record<string, DiffStats>
): DiffStatsByType {
  const result: DiffStatsByType = {
    production: { additions: 0, deletions: 0 },
    snapshot: { additions: 0, deletions: 0 },
    test: { additions: 0, deletions: 0 },
  };

  for (const path of paths) {
    const stats = statsByPath[path];

    if (!stats) {
      continue;
    }

    const total = result[getFileType(path)];
    total.additions += stats.additions;
    total.deletions += stats.deletions;
  }

  return result;
}

export function renderStats(
  container: HTMLElement,
  stats: DiffStatsByType,
  types: FileType[] = FILE_TYPES
) {
  const signature = JSON.stringify([stats, types]);

  if (container.getAttribute(ATTRIBUTE_SIGNATURE) === signature) {
    return;
  }

  container.setAttribute(ATTRIBUTE_SIGNATURE, signature);
  container.replaceChildren(...createStatsNodes(stats, types));
}

export function parseStats(text: string): DiffStats | undefined {
  const match = text.match(STATS_REGEX);

  if (!match) {
    return undefined;
  }

  return {
    additions: parseNumber(match[1]),
    deletions: parseNumber(match[2]),
  };
}

export function updateSummary(stats: DiffStatsByType) {
  const diffstat = document.getElementById("diffstat");

  if (!diffstat?.parentElement) {
    return;
  }

  renderSummary(diffstat.parentElement, diffstat, stats, "16px");
}

export function renderSummary(
  parent: HTMLElement,
  before: Node | null,
  stats: DiffStatsByType,
  marginRight: string
) {
  let summary = parent.querySelector(
    ":scope > [" + ATTRIBUTE_SUMMARY + "]"
  ) as HTMLElement;

  if (!summary) {
    summary = document.createElement("span");
    summary.setAttribute(ATTRIBUTE_SUMMARY, "true");
    summary.style.marginRight = marginRight;
    parent.insertBefore(summary, before);
  }

  renderStats(summary, stats);
}

function createStatsNodes(
  stats: DiffStatsByType,
  types: FileType[]
): HTMLElement[] {
  const isSingleType = types.length === 1;

  return types.filter(
    (type) =>
      isSingleType ||
      type !== "snapshot" ||
      stats[type].additions ||
      stats[type].deletions
  ).map((type, index) => {
    const segment = document.createElement("span");

    if (index > 0) {
      segment.style.marginLeft = "8px";
    }

    segment.append(
      isSingleType ? "" : FILE_TYPE_LABELS[type] + " ",
      createCount(`+${formatNumber(stats[type].additions)}`, "color-fg-success"),
      " ",
      createCount(`−${formatNumber(stats[type].deletions)}`, "color-fg-danger")
    );

    return segment;
  });
}

function createCount(text: string, className: string) {
  const count = document.createElement("span");
  count.className = className;
  count.textContent = text;
  return count;
}

function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

function parseNumber(value: string) {
  return parseInt(value.replace(/,/g, ""), 10);
}
