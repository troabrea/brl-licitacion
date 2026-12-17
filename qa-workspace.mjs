import assert from "node:assert/strict";
import { seed } from "./engine.js";
import {
  assignRowKeys,
  mergeExpediente,
  validateExpediente,
} from "./expediente-data.js";

let next = 0;
const base = assignRowKeys(seed(), () => String(++next));
assert(validateExpediente(seed()));
assert(!validateExpediente(seed(), true));
assert(validateExpediente(base, true));

const local = structuredClone(base);
const remote = structuredClone(base);
local.projects[0].client = "Cliente actualizado";
remote.projects[0].proof = "Constancia";
remote.projects.unshift({ rowKey: "nuevo", title: "Nueva referencia" });
local.qs[0].owner = "Ana";
remote.team[0].person = "Luis";

let merged = mergeExpediente(base, local, remote);
assert.deepEqual(merged.conflicts, []);
assert.equal(merged.data.projects[0].rowKey, "nuevo");
assert.equal(merged.data.projects[1].client, "Cliente actualizado");
assert.equal(merged.data.projects[1].proof, "Constancia");
assert.equal(merged.data.qs[0].owner, "Ana");
assert.equal(merged.data.team[0].person, "Luis");

remote.qs[0].owner = "Mario";
merged = mergeExpediente(base, local, remote);
assert.deepEqual(merged.conflicts, [
  { path: ["qs", base.qs[0].rowKey, "owner"], local: "Ana", remote: "Mario" },
]);
assert.equal(merged.data.qs[0].owner, "Mario");
assert.equal(
  mergeExpediente(base, local, remote, true).data.qs[0].owner,
  "Ana",
);
assert.equal(merged.data.projects[1].client, "Cliente actualizado");

local.qs.shift();
merged = mergeExpediente(base, local, remote);
assert.deepEqual(merged.conflicts[0].path, ["qs", base.qs[0].rowKey]);
assert.equal(merged.data.qs.length, base.qs.length);
assert.equal(
  mergeExpediente(base, local, remote, true).data.qs.length,
  base.qs.length - 1,
);

remote.projects[1].rowKey = remote.projects[0].rowKey;
assert(!validateExpediente(remote, true));
console.log("Pruebas de edición compartida correctas");
