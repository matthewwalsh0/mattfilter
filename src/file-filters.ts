import { DiffStatsByType, renderStats } from "./diff-stats";
import { FileType, isFileType } from "./file-types";

const ATTRIBUTE = "data-mattfilter";
const ATTRIBUTE_OPTION = "data-mattfilter-option";
const ATTRIBUTE_STATS = "data-mattfilter-stats";
const ATTRIBUTE_TYPE = "data-mattfilter-type";

export function isUpdated(): boolean {
  return Boolean(getContainer().querySelector("[" + ATTRIBUTE + "]"));
}

export function addDivider() {
  const dividerReference = getContainer().querySelector(".SelectMenu-divider");

  const newDivider = dividerReference.cloneNode(true);

  getForm().appendChild(newDivider);
}

export function addHeader(text: string) {
  const headerReference = getContainer().querySelector(".SelectMenu-header");

  const header = headerReference.cloneNode(true) as HTMLElement;
  header.querySelector("h3").textContent = text;
  header.setAttribute(ATTRIBUTE, "true");

  getForm().appendChild(header);
}

export function addOption(text: string, key: string, onClick: () => void) {
  addCheckbox(text, ATTRIBUTE_OPTION, key, false, onClick);
}

export function addTypeOption(
  text: string,
  type: FileType,
  checked: boolean,
  onClick: () => void
) {
  addCheckbox(text, ATTRIBUTE_TYPE, type, checked, onClick);
}

export function getSelectedOwners(): string[] {
  return getInputs(ATTRIBUTE_OPTION)
    .filter((input) => input.checked)
    .map((input) => input.getAttribute(ATTRIBUTE_OPTION));
}

export function getUncheckedTypes(): FileType[] {
  return getInputs(ATTRIBUTE_TYPE)
    .filter((input) => !input.checked)
    .map((input) => input.getAttribute(ATTRIBUTE_TYPE))
    .filter(isFileType);
}

export function getOwnerStatsKey(owner: string) {
  return `${ATTRIBUTE_OPTION}:${owner}`;
}

export function getTypeStatsKey(type: FileType) {
  return `${ATTRIBUTE_TYPE}:${type}`;
}

export function updateOptionStats(
  key: string,
  stats: DiffStatsByType,
  types?: FileType[]
) {
  const container = [
    ...document.querySelectorAll("[" + ATTRIBUTE_STATS + "]"),
  ].find((element) => element.getAttribute(ATTRIBUTE_STATS) === key);

  if (container) {
    renderStats(container as HTMLElement, stats, types);
  }
}

function addCheckbox(
  text: string,
  attribute: string,
  key: string,
  checked: boolean,
  onClick: () => void
) {
  const label = document.createElement("label");
  label.className = "SelectMenu-item";
  label.setAttribute("role", "menuitem");

  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "mr-2";
  input.checked = checked;
  input.setAttribute(attribute, key);
  input.addEventListener("change", () => onClick());

  const content = document.createElement("span");
  content.textContent = text;

  const stats = document.createElement("span");
  stats.className = "d-block text-small color-fg-muted";
  stats.setAttribute(ATTRIBUTE_STATS, `${attribute}:${key}`);
  content.appendChild(stats);

  label.append(input, content);

  getForm().appendChild(label);
}

function getInputs(attribute: string): HTMLInputElement[] {
  return [
    ...document.querySelectorAll("[" + attribute + "]"),
  ] as HTMLInputElement[];
}

function getForm() {
  return getContainer().querySelector(".js-file-filter-form");
}

function getContainer() {
  return document.querySelector(".js-file-filter");
}
