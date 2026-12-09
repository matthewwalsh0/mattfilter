import {
  DiffStats,
  DiffStatsByType,
  getStatsByType,
  parseStats,
  renderStats,
  renderSummary,
} from "./diff-stats";
import { FILE_TYPES, FILE_TYPE_LABELS, FileType, getFileType } from "./file-types";
import * as Storage from "./storage";

const ATTRIBUTE_MENU = "data-mattfilter-menu";
const ATTRIBUTE_OPTION = "data-mattfilter-option";
const NO_OWNER = "No Owner";

type DiffFile = {
  element: HTMLElement;
  owners: string[];
  path: string;
  stats?: DiffStats;
};

type Option = {
  count: number;
  key: string;
  label: string;
  stats: DiffStatsByType;
  types?: FileType[];
};

type OptionGroup = {
  label: string;
  name: "owner" | "type";
  options: Option[];
};

let isObserving = false;
let isMenuUpdateScheduled = false;
let selectedOwners: string[] = [];
let selectedOwnersPathname = "";

export function isActive(): boolean {
  return Boolean(document.getElementById("diff-file-tree-filter"));
}

export function update() {
  if (selectedOwnersPathname !== window.location.pathname) {
    selectedOwners = [];
    selectedOwnersPathname = window.location.pathname;
  }

  observeMenu();

  const files = getDiffFiles();
  const statsByPath = getStatsByPath(files);
  const filesByOwner = getFilesByOwner(files);

  selectedOwners = selectedOwners.filter((owner) => filesByOwner[owner]);

  updateSummary(getStatsByType(Object.keys(statsByPath), statsByPath));
  updateMenu();
  filter(files);
}

function filter(files: DiffFile[]) {
  const hiddenTypes = Storage.getHiddenTypes();
  const ownersByPath: Record<string, string[]> = {};

  for (const file of files) {
    ownersByPath[file.path] = file.owners;
  }

  const isVisible = (path: string) => {
    const owners = ownersByPath[path] ?? [NO_OWNER];

    const isOwnerVisible =
      !selectedOwners.length ||
      selectedOwners.some((owner) => owners.includes(owner));

    return isOwnerVisible && !hiddenTypes.includes(getFileType(path));
  };

  for (const file of files) {
    setVisibility(file.element, isVisible(file.path));
  }

  const treeItems = getTreeItems();
  const treeFiles = treeItems.filter((item) => !isDirectory(item));

  for (const item of treeFiles) {
    setVisibility(item, isVisible(item.id));
  }

  for (const directory of treeItems.filter(isDirectory)) {
    const children = [
      ...directory.querySelectorAll("li[role='treeitem']"),
    ].filter((item) => !isDirectory(item as HTMLElement)) as HTMLElement[];

    const isDirectoryVisible =
      !children.length ||
      children.some((child) => child.style.display !== "none");

    setVisibility(directory, isDirectoryVisible);
  }

  const button = getFilterButton();

  if (button) {
    const color =
      hiddenTypes.length || selectedOwners.length
        ? "var(--fgColor-accent, #0969da)"
        : "";

    if (button.style.color !== color) {
      button.style.color = color;
    }
  }
}

function updateSummary(stats: DiffStatsByType) {
  const total = [...document.querySelectorAll(".sr-only")].find(
    (element) =>
      element.textContent.startsWith("Lines changed:") &&
      !element.closest("[data-diff-header-wrapper]")
  );

  if (total?.parentElement) {
    renderSummary(
      total.parentElement,
      total.parentElement.firstChild,
      stats,
      "8px"
    );
  }
}

function observeMenu() {
  if (isObserving) {
    return;
  }

  isObserving = true;

  new MutationObserver(() => {
    if (isMenuUpdateScheduled) {
      return;
    }

    isMenuUpdateScheduled = true;

    requestAnimationFrame(() => {
      isMenuUpdateScheduled = false;

      try {
        updateMenu();
      } catch (e) {
        console.error("MattFilter - Error", e);
      }
    });
  }).observe(document.body, { childList: true, subtree: true });
}

function updateMenu() {
  const menu = getMenu();

  if (!menu) {
    return;
  }

  const groups = getOptionGroups();
  const signature = JSON.stringify(groups);
  const existing = [...menu.querySelectorAll(":scope > [" + ATTRIBUTE_MENU + "]")];

  if (
    existing.length &&
    existing[0].getAttribute(ATTRIBUTE_MENU) === signature
  ) {
    return;
  }

  const groupTemplates = [
    ...menu.querySelectorAll(
      ":scope > li[data-component='ActionList.Group']:not([" +
        ATTRIBUTE_MENU +
        "])"
    ),
  ];

  const groupTemplate =
    groupTemplates.find((group) =>
      group.querySelector("[data-component='GroupHeadingWrap']")
    ) ?? groupTemplates[0];

  const dividerTemplate = menu.querySelector(
    ":scope > li[data-component='ActionList.Divider']:not([" +
      ATTRIBUTE_MENU +
      "])"
  );

  const itemTemplates = [
    ...menu.querySelectorAll(
      "li[role='menuitemcheckbox']:not([" + ATTRIBUTE_OPTION + "])"
    ),
  ];

  const itemTemplate =
    itemTemplates.find((item) =>
      item.querySelector("[data-component='CounterLabel']")
    ) ?? itemTemplates[0];

  if (!groupTemplate || !itemTemplate) {
    return;
  }

  for (const element of existing) {
    element.remove();
  }

  const hiddenTypes = Storage.getHiddenTypes();

  for (const group of groups) {
    const divider = dividerTemplate
      ? (dividerTemplate.cloneNode(true) as HTMLElement)
      : document.createElement("li");

    const groupElement = createGroup(
      groupTemplate,
      itemTemplate,
      group,
      (option) =>
        group.name === "type"
          ? !hiddenTypes.includes(option.key as FileType)
          : selectedOwners.includes(option.key)
    );

    divider.setAttribute(ATTRIBUTE_MENU, signature);
    groupElement.setAttribute(ATTRIBUTE_MENU, signature);

    menu.append(divider, groupElement);
  }
}

function createGroup(
  groupTemplate: Element,
  itemTemplate: Element,
  group: OptionGroup,
  isChecked: (option: Option) => boolean
): HTMLElement {
  const id = `mattfilter-${group.name}`;
  const groupElement = groupTemplate.cloneNode(false) as HTMLElement;

  const headingTemplate = groupTemplate.querySelector(
    "[data-component='GroupHeadingWrap']"
  );

  if (headingTemplate) {
    const heading = headingTemplate.cloneNode(true) as HTMLElement;
    const headingText = heading.querySelector("[id]") ?? heading;

    headingText.id = `${id}-heading`;
    headingText.textContent = group.label;

    groupElement.appendChild(heading);
  }

  const list = (
    groupTemplate.querySelector("ul[role='group']") ??
    document.createElement("ul")
  ).cloneNode(false) as HTMLElement;

  list.setAttribute("aria-label", group.label);
  list.setAttribute("role", "group");

  for (const option of group.options) {
    list.appendChild(
      createItem(itemTemplate, group.name, option, isChecked(option))
    );
  }

  groupElement.appendChild(list);

  return groupElement;
}

function createItem(
  template: Element,
  name: OptionGroup["name"],
  option: Option,
  checked: boolean
): HTMLElement {
  const id = `mattfilter-${name}-${option.key.replace(/[^\w-]/g, "-")}`;
  const item = template.cloneNode(true) as HTMLElement;

  item.id = id;
  item.tabIndex = -1;
  item.removeAttribute("aria-keyshortcuts");
  item.removeAttribute("data-telemetry-action");
  item.setAttribute("aria-checked", String(checked));
  item.setAttribute("aria-labelledby", `${id}--label`);
  item.setAttribute(ATTRIBUTE_OPTION, `${name}:${option.key}`);

  const label = item.querySelector(
    "[data-component='ActionList.Item.Label']"
  ) as HTMLElement;

  const trailing = item.querySelector(
    "[data-component='ActionList.TrailingVisual']"
  ) as HTMLElement;

  const counter = trailing?.querySelector("[data-component='CounterLabel']");

  if (trailing) {
    trailing.id = `${id}--trailing-visual`;
  }

  if (counter) {
    counter.textContent = String(option.count);

    for (const hidden of trailing.querySelectorAll(
      ":scope > :not([data-component='CounterLabel'])"
    )) {
      hidden.textContent = ` (${option.count})`;
    }
  }

  if (label) {
    label.id = `${id}--label`;
    label.textContent = counter
      ? option.label
      : `${option.label} (${option.count})`;

    const stats = document.createElement("span");

    Object.assign(stats.style, {
      color: "var(--fgColor-muted, #59636e)",
      display: "block",
      fontSize: "12px",
      fontWeight: "normal",
      whiteSpace: "normal",
    });

    renderStats(stats, option.stats, option.types);
    label.appendChild(stats);
  }

  const toggle = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();

    const isChecked = item.getAttribute("aria-checked") !== "true";
    item.setAttribute("aria-checked", String(isChecked));

    onOptionChange(name);
  };

  item.addEventListener("click", toggle);

  item.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      toggle(event);
    }
  });

  return item;
}

function onOptionChange(name: OptionGroup["name"]) {
  const items = [
    ...document.querySelectorAll("[" + ATTRIBUTE_OPTION + "]"),
  ].map((item) => ({
    checked: item.getAttribute("aria-checked") === "true",
    value: item.getAttribute(ATTRIBUTE_OPTION),
  }));

  if (name === "type") {
    Storage.setHiddenTypes(
      items
        .filter((item) => item.value.startsWith("type:") && !item.checked)
        .map((item) => item.value.slice("type:".length) as FileType)
    );
  } else {
    selectedOwners = items
      .filter((item) => item.value.startsWith("owner:") && item.checked)
      .map((item) => item.value.slice("owner:".length));
  }

  filter(getDiffFiles());
}

function getOptionGroups(): OptionGroup[] {
  const files = getDiffFiles();
  const statsByPath = getStatsByPath(files);
  const filesByOwner = getFilesByOwner(files);

  const filesByType: Record<FileType, string[]> = {
    production: [],
    snapshot: [],
    test: [],
  };

  for (const file of files) {
    filesByType[getFileType(file.path)].push(file.path);
  }

  return [
    {
      label: "Filter by type",
      name: "type",
      options: FILE_TYPES.map((type) => ({
        count: filesByType[type].length,
        key: type,
        label: FILE_TYPE_LABELS[type],
        stats: getStatsByType(filesByType[type], statsByPath),
        types: [type],
      })),
    },
    {
      label: "Filter by ownership",
      name: "owner",
      options: Object.keys(filesByOwner)
        .sort()
        .map((owner) => ({
          count: filesByOwner[owner].length,
          key: owner,
          label: owner,
          stats: getStatsByType(filesByOwner[owner], statsByPath),
        })),
    },
  ];
}

function getDiffFiles(): DiffFile[] {
  const user = getUser();

  return [...document.querySelectorAll("[role='region'][id^='diff-']")]
    .map((region): DiffFile | undefined => {
      const header = region.querySelector("[data-diff-header-wrapper]");
      const path = getHeaderPath(header);

      if (!header || !path) {
        return undefined;
      }

      const stats = [...header.querySelectorAll(".sr-only")]
        .map((element) => parseStats(element.textContent))
        .find(Boolean);

      const element = (region.closest("[class*='diffEntry__']") ??
        region) as HTMLElement;

      return { element, owners: getHeaderOwners(header, user), path, stats };
    })
    .filter((file): file is DiffFile => Boolean(file));
}

function getFilesByOwner(files: DiffFile[]): Record<string, string[]> {
  const user = getUser();
  const result: Record<string, string[]> = {};

  for (const file of files) {
    for (const owner of file.owners) {
      if (owner === user) {
        continue;
      }

      result[owner] = [...(result[owner] ?? []), file.path];
    }
  }

  return result;
}

function getFilterButton() {
  return document.querySelector(
    "#diff-file-tree-filter button[aria-haspopup]"
  ) as HTMLButtonElement | null;
}

function getHeaderOwners(header: Element, user: string | undefined) {
  const tooltip = [...header.querySelectorAll("[role='tooltip'], [popover]")]
    .map((element) => element.textContent.trim())
    .find((text) => text.startsWith("Owned by"));

  if (!tooltip) {
    return [NO_OWNER];
  }

  const text = tooltip.replace(/\(from CODEOWNERS.*\)$/, "");
  const owners = (text.match(/@[\w.-]+(?:\/[\w.-]+)?/g) ?? []).map((owner) =>
    owner.slice(1)
  );

  if (user && /\byou\b/.test(text)) {
    owners.push(user);
  }

  return owners.length ? owners : [NO_OWNER];
}

function getHeaderPath(header: Element | null) {
  const text = header
    ?.querySelector("h3 code")
    ?.textContent.replace(/\u200e/g, "")
    .trim();

  return text?.split(" → ").pop();
}

function getMenu() {
  const button = getFilterButton();

  if (button?.getAttribute("aria-expanded") !== "true") {
    return undefined;
  }

  const labelIds = [
    button.id,
    ...(button.getAttribute("aria-labelledby") ?? "").split(/\s+/),
  ].filter(Boolean);

  return [...document.querySelectorAll("ul[role='menu']")].find((menu) =>
    labelIds.includes(menu.getAttribute("aria-labelledby"))
  ) as HTMLElement | undefined;
}

function getStatsByPath(files: DiffFile[]) {
  const result: Record<string, DiffStats> = {};

  for (const file of files) {
    if (file.stats) {
      result[file.path] = file.stats;
    }
  }

  return result;
}

function getTreeItems() {
  return [
    ...document.querySelectorAll("#pr-file-tree li[role='treeitem']"),
  ] as HTMLElement[];
}

function getUser() {
  return (
    document
      .querySelector(
        "meta[name='octolytics-actor-login'], meta[name='user-login']"
      )
      ?.getAttribute("content")
      ?.trim() || undefined
  );
}

function isDirectory(item: HTMLElement) {
  return item.hasAttribute("aria-expanded");
}

function setVisibility(element: HTMLElement, isVisible: boolean) {
  const display = isVisible ? "" : "none";

  if (element.style.display !== display) {
    element.style.display = display;
  }
}
