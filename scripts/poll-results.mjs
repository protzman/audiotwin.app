// Tallies the "how should we match you?" poll (matchPoll/{uid}) and lists the typed ideas.
// Uses your gcloud login, so nothing to install: run `node scripts/poll-results.mjs`.
import { execSync } from "node:child_process";

const project = "audiotwin-app";
const token = execSync("gcloud auth print-access-token", { encoding: "utf8" }).trim();
const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/matchPoll`;

const votes = [];
let pageToken = "";
do {
  const res = await fetch(`${base}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`, {
    headers: { Authorization: `Bearer ${token}`, "x-goog-user-project": project },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const page = await res.json();
  for (const d of page.documents ?? []) {
    const f = d.fields;
    votes.push({
      match: f.match?.stringValue,
      groupSize: f.groupSize?.stringValue,
      idea: f.idea?.stringValue ?? "",
      locale: f.locale?.stringValue,
      at: f.createdAt?.timestampValue,
    });
  }
  pageToken = page.nextPageToken ?? "";
} while (pageToken);

const labels = {
  artists5: "Exact top 5 artists (100%)",
  mix: "3 of top 5 artists + songs",
  songs3: "3 of top 5 songs",
  one: "1 (one-on-one)",
  small: "3–5",
  medium: "6–10",
  large: "10+",
};
const tally = (key) => {
  const counts = {};
  for (const v of votes) counts[v[key]] = (counts[v[key]] ?? 0) + 1;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([k, n]) =>
        `  ${String(n).padStart(5)}  ${Math.round((n / votes.length) * 100)}%  ${labels[k] ?? k}`,
    )
    .join("\n");
};

console.log(`${votes.length} votes\n`);
if (!votes.length) process.exit(0);
console.log(`How to match:\n${tally("match")}\n`);
console.log(`Group size:\n${tally("groupSize")}\n`);
console.log(`Language:\n${tally("locale")}\n`);
const ideas = votes.filter((v) => v.idea).sort((a, b) => (a.at < b.at ? 1 : -1));
console.log(`Ideas (${ideas.length}, newest first):`);
for (const v of ideas) console.log(`- [${v.locale}] ${v.idea.replace(/\s+/g, " ")}`);
