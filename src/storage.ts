import { FileType, isFileType } from "./file-types";

const KEY_HIDDEN_TYPES = "mattfilter:hidden-types";

export function getHiddenTypes(): FileType[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY_HIDDEN_TYPES) ?? "[]");
    return Array.isArray(value) ? value.filter(isFileType) : [];
  } catch {
    return [];
  }
}

export function setHiddenTypes(types: FileType[]) {
  localStorage.setItem(KEY_HIDDEN_TYPES, JSON.stringify(types));
}
