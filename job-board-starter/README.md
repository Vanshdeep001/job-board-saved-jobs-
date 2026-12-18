# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Saved jobs

### What I built

- A **Save** button on each job. Once a job is saved its button shows "Saved".
- A **Saved jobs** list under the search results, with a **Remove** button on each job.
- The API:

  | Request | Result |
  | --- | --- |
  | `GET /api/saved` | `200` with the saved jobs (full job objects), in the order they were saved |
  | `POST /api/saved` with `{ "jobId": "j1" }` | `201` with the job, or `200` if it was already saved (no duplicate) |
  | | `400` if the body has no `jobId` string, `404` if no job has that id |
  | `DELETE /api/saved/:jobId` | `204`, or `404` if that job is not saved |

- Saved ids are stored in `data/saved.json`, which is created on the first save, so they last across reloads and restarts.

Code: `lib/saved.js` (the file-backed store), the routes in `server.js`, and `public/app.js`.

### Run it and the tests

```
npm start      # http://localhost:3000
npm test       # 17 tests: the starter's, the store (test/saved.test.js) and the API (test/saved-api.test.js)
```

The API tests start the real server on a free port with a temporary saved file, so they never touch `data/saved.json`.

### One decision: store job ids only, not copies of jobs

The saved file holds only job ids, for example `["j2", "j5"]`. `GET /api/saved` looks each id up in `jobs.json` when it is called. This means:

- a saved job always shows the current title and stipend, never an old copy;
- the duplicate check is just "is this id already in the list";
- a job removed from `jobs.json` drops out of the saved list instead of showing stale data.

The store also runs its changes one at a time. Two quick clicks, or two requests at the same moment, cannot overwrite each other's change to the file. There is a test for this.

### What I would do next

- Saved lists per student. Right now there is one shared list, because there are no logins.
- Write the file atomically (write to a temporary file, then rename it), so a crash mid-write cannot corrupt it.
- Move to SQLite once there are many users or many writes.
- Browser tests for the page itself. The page logic is small, and it is only checked by hand so far.

### Use of AI tools

Claude Code (an AI coding assistant) wrote the saved-jobs code, tests and this section. I reviewed it, ran the app and the tests, and checked each part of the brief.
