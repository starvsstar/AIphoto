import test from "node:test";
import assert from "node:assert/strict";

import cleanSelectionUtils from "./clean-selection.js";

const { expandSelectionIds, toggleSelectionIds, getLinkedSelectionSummary } = cleanSelectionUtils;

const metadata = [
  {
    id: "CBOR:ActionsSoftwareAgentName",
    field: "ActionsSoftwareAgentName",
    deletable: true,
    deleted: false,
    deleteTarget: "JUMBF:All",
    deleteScope: "container"
  },
  {
    id: "CBOR:ActionsWhen",
    field: "ActionsWhen",
    deletable: true,
    deleted: false,
    deleteTarget: "JUMBF:All",
    deleteScope: "container"
  },
  {
    id: "PNG:prompt",
    field: "prompt",
    deletable: true,
    deleted: false,
    deleteTarget: "PNG:prompt",
    deleteScope: "field"
  },
  {
    id: "PNG:ImageWidth",
    field: "ImageWidth",
    deletable: false,
    deleted: false,
    deleteTarget: "PNG:ImageWidth",
    deleteScope: "field"
  }
];

test("expandSelectionIds includes all deletable fields that share a container target", () => {
  assert.deepEqual(
    expandSelectionIds(metadata, ["CBOR:ActionsSoftwareAgentName"]),
    ["CBOR:ActionsSoftwareAgentName", "CBOR:ActionsWhen"]
  );
});

test("toggleSelectionIds removes all linked container-backed fields together", () => {
  const selected = new Set(["CBOR:ActionsSoftwareAgentName", "CBOR:ActionsWhen"]);

  assert.deepEqual(
    Array.from(toggleSelectionIds(metadata, selected, "CBOR:ActionsWhen")).sort(),
    []
  );
});

test("getLinkedSelectionSummary reports extra linked fields", () => {
  assert.deepEqual(
    getLinkedSelectionSummary(metadata, "CBOR:ActionsSoftwareAgentName"),
    {
      deleteTarget: "JUMBF:All",
      deleteScope: "container",
      linkedCount: 2,
      extraCount: 1
    }
  );
  assert.equal(getLinkedSelectionSummary(metadata, "PNG:prompt"), null);
});
