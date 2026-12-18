import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

let dir;
let savedFile;
let server;
let baseUrl;

async function start() {
  server = createApp({ savedFile }).listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${server.address().port}`;
}

async function stop() {
  server.close();
  await once(server, "close");
}

function api(path, { method = "GET", body } = {}) {
  return fetch(baseUrl + path, {
    method,
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : body && JSON.stringify(body),
  });
}

const save = (jobId) => api("/api/saved", { method: "POST", body: { jobId } });
const savedIds = async () => (await (await api("/api/saved")).json()).map((job) => job.id);

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "saved-api-"));
  savedFile = join(dir, "saved.json");
  await start();
});

afterEach(async () => {
  await stop();
  await rm(dir, { recursive: true, force: true });
});

test("GET /api/saved is empty at first", async () => {
  const res = await api("/api/saved");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});

test("POST /api/saved saves a job and returns it", async () => {
  const res = await save("j2");
  assert.equal(res.status, 201);
  assert.equal((await res.json()).company, "Kite Learning");

  const list = await (await api("/api/saved")).json();
  assert.deepEqual(list.map((job) => [job.id, job.title]), [["j2", "Frontend Developer Intern"]]);
});

test("saving the same job twice keeps one copy", async () => {
  assert.equal((await save("j1")).status, 201);
  assert.equal((await save("j1")).status, 200);
  assert.deepEqual(await savedIds(), ["j1"]);
});

test("an unknown job id gets a 404 with a clear error", async () => {
  const res = await save("nope");
  assert.equal(res.status, 404);
  assert.match((await res.json()).error, /No job with id "nope"/);
  assert.deepEqual(await savedIds(), []);
});

test("a missing or malformed body gets a 400", async () => {
  for (const body of [{}, { jobId: 42 }, { jobId: "" }, "{not json", ""]) {
    const res = await api("/api/saved", { method: "POST", body });
    assert.equal(res.status, 400, `body: ${JSON.stringify(body)}`);
    assert.ok((await res.json()).error);
  }
});

test("DELETE /api/saved/:jobId removes a saved job", async () => {
  await save("j1");
  await save("j4");
  const res = await api("/api/saved/j1", { method: "DELETE" });
  assert.equal(res.status, 204);
  assert.deepEqual(await savedIds(), ["j4"]);
});

test("DELETE of a job that is not saved gets a 404", async () => {
  const res = await api("/api/saved/j1", { method: "DELETE" });
  assert.equal(res.status, 404);
  assert.match((await res.json()).error, /not saved/);
});

test("saved jobs survive a server restart", async () => {
  await save("j6");
  await stop();
  await start();
  assert.deepEqual(await savedIds(), ["j6"]);
});
