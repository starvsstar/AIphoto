import test from "node:test";
import assert from "node:assert/strict";

import metadataUtils from "./metadata.js";

const { mergeDeletedMetadata, selectDetailRows } = metadataUtils;

test("selectDetailRows falls back to available metadata when preferred categories are absent", () => {
  const metadata = [
    { id: "basic-1", field: "FileName", value: "demo.png", category: "basic", risk: "low" },
    { id: "copyright-1", field: "Author", value: "Unknown", category: "copyright", risk: "medium" },
    { id: "raw-1", field: "Workflow", value: "ComfyUI", category: "raw", risk: "low" }
  ];

  const rows = selectDetailRows(metadata);

  assert.equal(rows.length, 3);
  assert.deepEqual(
    rows.map((item) => item.id),
    ["basic-1", "copyright-1", "raw-1"]
  );
});

test("selectDetailRows prioritizes key categories and keeps every row by default", () => {
  const metadata = [
    { id: "basic-1", field: "FileName", value: "demo.png", category: "basic", risk: "low" },
    { id: "device-1", field: "Make", value: "Canon", category: "device", risk: "medium" },
    { id: "time-1", field: "DateTimeOriginal", value: "2026:05:19 10:00:00", category: "time", risk: "high" },
    { id: "location-1", field: "GPSLatitude", value: "31.23", category: "location", risk: "high" },
    { id: "software-1", field: "Software", value: "Photoshop", category: "software", risk: "medium" },
    { id: "ai-1", field: "Prompt", value: "mountain lake", category: "ai", risk: "high" },
    { id: "device-2", field: "Model", value: "EOS R5", category: "device", risk: "medium" },
    { id: "time-2", field: "ModifyDate", value: "2026:05:19 10:01:00", category: "time", risk: "medium" },
    { id: "device-3", field: "SerialNumber", value: "1234", category: "device", risk: "high" }
  ];

  const rows = selectDetailRows(metadata);

  assert.equal(rows.length, 9);
  assert.deepEqual(
    rows.map((item) => item.id),
    ["device-1", "time-1", "location-1", "software-1", "ai-1", "device-2", "time-2", "device-3", "basic-1"]
  );
});

test("selectDetailRows can still be capped explicitly", () => {
  const metadata = [
    { id: "basic-1", field: "FileName", value: "demo.png", category: "basic", risk: "low" },
    { id: "device-1", field: "Make", value: "Canon", category: "device", risk: "medium" },
    { id: "time-1", field: "DateTimeOriginal", value: "2026:05:19 10:00:00", category: "time", risk: "high" }
  ];

  const rows = selectDetailRows(metadata, 2);

  assert.deepEqual(
    rows.map((item) => item.id),
    ["device-1", "time-1"]
  );
});

test("mergeDeletedMetadata only marks explicitly removed fields as deleted", () => {
  const before = [
    { id: "CBOR:ActionsSoftwareAgentName", field: "ActionsSoftwareAgentName", value: "gpt-image", category: "ai", risk: "medium", deletable: true },
    { id: "CBOR:ActionsWhen", field: "ActionsWhen", value: "2026:05:12", category: "time", risk: "high", deletable: true },
    { id: "PNG:ImageWidth", field: "ImageWidth", value: "1672", category: "basic", risk: "low", deletable: false }
  ];
  const after = [
    { id: "PNG:ImageWidth", field: "ImageWidth", value: "1672", category: "basic", risk: "low", deletable: false }
  ];
  const removed = [
    { id: "CBOR:ActionsSoftwareAgentName", field: "ActionsSoftwareAgentName", value: "gpt-image", category: "ai", risk: "medium", deletable: true }
  ];

  const merged = mergeDeletedMetadata(before, after, removed);

  assert.deepEqual(
    merged.map((item) => ({ id: item.id, deleted: item.deleted || false, deletable: item.deletable })),
    [
      { id: "PNG:ImageWidth", deleted: false, deletable: false },
      { id: "CBOR:ActionsSoftwareAgentName", deleted: true, deletable: false }
    ]
  );
});
