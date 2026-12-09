export type FileType = "production" | "test" | "snapshot";

export const FILE_TYPES: FileType[] = ["production", "test", "snapshot"];

export const FILE_TYPE_LABELS: Record<FileType, string> = {
  production: "Production",
  snapshot: "Snapshots",
  test: "Tests",
};

const SNAPSHOT_REGEX = /(^|\/)__snapshots__\/|\.snap$/;

const TEST_REGEX =
  /(^|\/)(__tests__|__mocks__|__fixtures__|test|tests|e2e)\/|\.(test|spec)\.[^/]+$/;

export function getFileType(path: string): FileType {
  if (SNAPSHOT_REGEX.test(path)) {
    return "snapshot";
  }

  if (TEST_REGEX.test(path)) {
    return "test";
  }

  return "production";
}

export function isFileType(value: unknown): value is FileType {
  return FILE_TYPES.includes(value as FileType);
}
