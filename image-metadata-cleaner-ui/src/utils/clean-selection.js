function getDeleteTarget(item) {
  return item?.deleteTarget || item?.id;
}

function isSelectable(item) {
  return Boolean(item?.deletable) && !item?.deleted;
}

function getLinkedItems(metadata = [], itemOrId) {
  const item =
    typeof itemOrId === "string"
      ? metadata.find((entry) => entry.id === itemOrId)
      : itemOrId;

  if (!item || !isSelectable(item)) {
    return [];
  }

  const deleteTarget = getDeleteTarget(item);
  return metadata.filter((entry) => isSelectable(entry) && getDeleteTarget(entry) === deleteTarget);
}

export function expandSelectionIds(metadata = [], ids = []) {
  const expanded = new Set();

  ids.forEach((id) => {
    getLinkedItems(metadata, id).forEach((item) => expanded.add(item.id));
  });

  return Array.from(expanded);
}

export function toggleSelectionIds(metadata = [], selected = new Set(), id) {
  const next = new Set(selected);
  const linkedItems = getLinkedItems(metadata, id);
  if (linkedItems.length === 0) {
    return next;
  }

  const shouldSelect = linkedItems.some((item) => !next.has(item.id));
  linkedItems.forEach((item) => {
    if (shouldSelect) {
      next.add(item.id);
    } else {
      next.delete(item.id);
    }
  });

  return next;
}

export function getLinkedSelectionSummary(metadata = [], itemOrId) {
  const item =
    typeof itemOrId === "string"
      ? metadata.find((entry) => entry.id === itemOrId)
      : itemOrId;
  const linkedItems = getLinkedItems(metadata, item);

  if (!item || linkedItems.length <= 1 || (item.deleteScope || "field") !== "container") {
    return null;
  }

  return {
    deleteTarget: getDeleteTarget(item),
    deleteScope: item.deleteScope || "field",
    linkedCount: linkedItems.length,
    extraCount: linkedItems.length - 1
  };
}

export default {
  expandSelectionIds,
  toggleSelectionIds,
  getLinkedSelectionSummary
};
