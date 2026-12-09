import * as DiffStats from "./diff-stats";
import * as FileFilters from "./file-filters";
import * as FileTree from "./file-tree";
import * as FileContent from "./file-content";
import * as NewUI from "./new-ui";
import * as Storage from "./storage";
import { FILE_TYPES, FILE_TYPE_LABELS } from "./file-types";

let lastFilterSignature = "";

function updateFilterForm(onOwnerClick: () => void, onTypeClick: () => void) {
  if (FileFilters.isUpdated()) {
    return;
  }

  const filesByType = FileTree.getFilesByType();
  const hiddenTypes = Storage.getHiddenTypes();

  FileFilters.addDivider();
  FileFilters.addHeader("Filter by type");

  for (const type of FILE_TYPES) {
    const count = filesByType[type].length;
    const text = `${FILE_TYPE_LABELS[type]} (${count})`;
    const checked = !hiddenTypes.includes(type);

    FileFilters.addTypeOption(text, type, checked, onTypeClick);
  }

  const filesByOwner = FileTree.getFilesByOwner();

  FileFilters.addDivider();
  FileFilters.addHeader("Filter by ownership");

  const owners = Object.keys(filesByOwner).sort();

  for (const owner of owners) {
    const count = filesByOwner[owner].length;
    const text = `${owner} (${count})`;

    FileFilters.addOption(text, owner, onOwnerClick);
  }
}

function updateStats() {
  const statsByPath = FileContent.getStatsByPath();

  DiffStats.updateSummary(
    DiffStats.getStatsByType(Object.keys(statsByPath), statsByPath)
  );

  const filesByType = FileTree.getFilesByType();

  for (const type of FILE_TYPES) {
    FileFilters.updateOptionStats(
      FileFilters.getTypeStatsKey(type),
      DiffStats.getStatsByType(filesByType[type], statsByPath),
      [type]
    );
  }

  const filesByOwner = FileTree.getFilesByOwner();

  for (const owner of Object.keys(filesByOwner)) {
    FileFilters.updateOptionStats(
      FileFilters.getOwnerStatsKey(owner),
      DiffStats.getStatsByType(filesByOwner[owner], statsByPath)
    );
  }
}

function filter() {
  const ownerFilters = FileFilters.getSelectedOwners();
  const hiddenTypes = Storage.getHiddenTypes();

  const signature = JSON.stringify([
    window.location.pathname,
    ownerFilters,
    hiddenTypes,
    FileTree.getFileCount(),
    FileContent.getFileCount(),
  ]);

  if (signature === lastFilterSignature) {
    return;
  }

  lastFilterSignature = signature;

  const hiddenPaths = FileTree.filterFiles(ownerFilters, hiddenTypes);

  FileTree.hideEmptyDirectories();
  FileContent.hideFiles(hiddenPaths);
}

function isReady() {
  const path = window.location.pathname;

  return (
    path?.includes("/pull/") &&
    (path?.includes("/files") || path?.includes("/changes")) &&
    (FileTree.isLoaded() || NewUI.isActive())
  );
}

async function init() {
  try {
    if (!isReady()) {
      setTimeout(init, 1000);
      return;
    }

    const onOwnerClick = () => {
      filter();
    };

    const onTypeClick = () => {
      Storage.setHiddenTypes(FileFilters.getUncheckedTypes());
      filter();
    };

    setInterval(() => {
      if (!isReady()) {
        return;
      }

      try {
        if (NewUI.isActive()) {
          NewUI.update();
          return;
        }

        updateFilterForm(onOwnerClick, onTypeClick);
        updateStats();
        filter();
      } catch (e) {
        console.error("MattFilter - Error", e);
      }
    }, 1000);
  } catch (e) {
    console.error("MattFilter - Error", e);
  }
}

init();
