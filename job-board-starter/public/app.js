const jobsList = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const savedEmpty = document.getElementById("saved-empty");
const search = document.getElementById("search");
const message = document.getElementById("message");

let jobs = [];
let saved = [];

async function request(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

function jobItem(job, label, onClick) {
  const li = document.createElement("li");
  const text = document.createElement("span");
  text.textContent = `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
  const button = document.createElement("button");
  button.textContent = label;
  button.disabled = !onClick;
  if (onClick) button.addEventListener("click", onClick);
  li.append(text, button);
  return li;
}

function render() {
  const savedIds = new Set(saved.map((job) => job.id));
  jobsList.replaceChildren(
    ...jobs.map((job) => (savedIds.has(job.id) ? jobItem(job, "Saved") : jobItem(job, "Save", () => saveJob(job.id)))),
  );
  savedList.replaceChildren(...saved.map((job) => jobItem(job, "Remove", () => removeJob(job.id))));
  savedEmpty.hidden = saved.length > 0;
}

async function run(action) {
  try {
    message.textContent = "";
    await action();
    render();
  } catch (err) {
    message.textContent = err.message;
  }
}

const loadJobs = async () => { jobs = await request(`/api/jobs?q=${encodeURIComponent(search.value)}`); };
const loadSaved = async () => { saved = await request("/api/saved"); };

function saveJob(jobId) {
  return run(async () => {
    await request("/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    await loadSaved();
  });
}

function removeJob(jobId) {
  return run(async () => {
    await request(`/api/saved/${encodeURIComponent(jobId)}`, { method: "DELETE" });
    await loadSaved();
  });
}

search.addEventListener("input", () => run(loadJobs));
run(() => Promise.all([loadJobs(), loadSaved()]));
