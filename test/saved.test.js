import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSavedStore } from "../lib/saved.js";

let dir;
let file;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "saved-store-"));
  file = join(dir, "nested", "saved.json");
});

afterEach(() => rm(dir, { recursive: true, force: true }));

test("starts empty when the file does not exist", async () => {
  assert.deepEqual(await createSavedStore(file).list(), []);
});

test("add keeps one copy of each id, in the order saved", async () => {
  const store = createSavedStore(file);
  assert.equal(await store.add("j2"), true);
  assert.equal(await store.add("j1"), true);
  assert.equal(await store.add("j2"), false);
  assert.deepEqual(await store.list(), ["j2", "j1"]);
});

test("remove reports whether the id was saved", async () => {
  const store = createSavedStore(file);
  await store.add("j1");
  assert.equal(await store.remove("j1"), true);
  assert.equal(await store.remove("j1"), false);
  assert.deepEqual(await store.list(), []);
});

test("saved ids are written to the file and read by a new store", async () => {
  await createSavedStore(file).add("j3");
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), ["j3"]);
  assert.deepEqual(await createSavedStore(file).list(), ["j3"]);
});

test("changes made at the same time are all kept", async () => {
  const store = createSavedStore(file);
  await Promise.all(["j1", "j2", "j3", "j1"].map((id) => store.add(id)));
  assert.deepEqual((await store.list()).sort(), ["j1", "j2", "j3"]);
});

test("a corrupt file is reported, not silently emptied", async () => {
  await writeFile(join(dir, "bad.json"), "{not json");
  await assert.rejects(createSavedStore(join(dir, "bad.json")).list(), SyntaxError);
});
