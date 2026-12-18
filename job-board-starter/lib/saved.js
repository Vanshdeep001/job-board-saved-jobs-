// Saved job ids, kept in a JSON file on disk.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_SAVED_FILE = fileURLToPath(new URL("../data/saved.json", import.meta.url));

export function createSavedStore(file = DEFAULT_SAVED_FILE) {
  let queue = Promise.resolve();

  async function read() {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (err) {
      if (err.code === "ENOENT") return [];
      throw err;
    }
  }

  async function write(ids) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(ids, null, 2));
  }

  // Changes run one at a time so two requests at once cannot overwrite each other.
  // `change` returns the new list, or null when nothing changes.
  function update(change) {
    const result = queue.then(async () => {
      const next = change(await read());
      if (next) await write(next);
      return Boolean(next);
    });
    queue = result.catch(() => {});
    return result;
  }

  return {
    list: () => queue.then(read),
    add: (id) => update((ids) => (ids.includes(id) ? null : [...ids, id])),
    remove: (id) => update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : null)),
  };
}
