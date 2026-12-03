// Admin tools for reports and in-app messages. Uses your gcloud login (project owner), which
// bypasses the security rules, so nothing here is possible from the app itself.
//
//   node scripts/admin.mjs reports                         list reports, newest first
//   node scripts/admin.mjs send <uid> "message" [--days 14] message one account (shows once in the app)
//   node scripts/admin.mjs notices <uid>                   messages sent to an account, and whether seen
//   node scripts/admin.mjs resolve <reportId>              delete a handled report
import { execSync } from "node:child_process";

const project = "audiotwin-app";
const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
const token = execSync("gcloud auth print-access-token", { encoding: "utf8" }).trim();

async function api(path, init = {}) {
  const res = await fetch(`${base}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "x-goog-user-project": project,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

async function listAll(path) {
  const docs = [];
  let pageToken = "";
  do {
    const page = await api(`${path}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`);
    docs.push(...(page.documents ?? []));
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);
  return docs;
}

const str = (f) => f?.stringValue ?? "";
const time = (f) => f?.timestampValue ?? "";
const id = (doc) => doc.name.split("/").pop();
const when = (iso) => (iso ? iso.slice(0, 16).replace("T", " ") + " UTC" : "-");

const [cmd, ...args] = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};

if (cmd === "reports") {
  const docs = (await listAll("reports")).sort((a, b) =>
    time(a.fields.createdAt) < time(b.fields.createdAt) ? 1 : -1,
  );
  console.log(`${docs.length} reports\n`);
  for (const d of docs) {
    const f = d.fields;
    console.log(`${id(d)}  ${when(time(f.createdAt))}`);
    console.log(`  from: ${str(f.reporterId)}   pair: ${str(f.pairKey).slice(0, 12)}…`);
    console.log(`  ${str(f.reason).replace(/\s+/g, " ") || "(no reason)"}\n`);
  }
} else if (cmd === "send") {
  const days = Number(flag("days", "14"));
  const [uid, body] = args;
  if (!uid || !body) throw new Error('Usage: send <uid> "message" [--days 14]');
  if (body.length > 2000) throw new Error("Keep it under 2000 characters.");
  const now = new Date();
  const expires = new Date(now.getTime() + days * 86_400_000);
  const doc = await api(`inbox/${uid}/notices`, {
    method: "POST",
    body: JSON.stringify({
      fields: {
        body: { stringValue: body },
        createdAt: { timestampValue: now.toISOString() },
        expiresAt: { timestampValue: expires.toISOString() },
      },
    }),
  });
  console.log(
    `Sent ${id(doc)} to ${uid}. Shows next time they open the app; expires ${when(expires.toISOString())}.`,
  );
} else if (cmd === "notices") {
  const [uid] = args;
  if (!uid) throw new Error("Usage: notices <uid>");
  const docs = await listAll(`inbox/${uid}/notices`);
  if (!docs.length) console.log("No messages (or all expired).");
  for (const d of docs) {
    const f = d.fields;
    const seen = time(f.seenAt) ? `seen ${when(time(f.seenAt))}` : "not seen yet";
    console.log(
      `${id(d)}  sent ${when(time(f.createdAt))}  ${seen}  expires ${when(time(f.expiresAt))}`,
    );
    console.log(`  ${str(f.body).replace(/\s+/g, " ")}\n`);
  }
} else if (cmd === "resolve") {
  const [reportId] = args;
  if (!reportId) throw new Error("Usage: resolve <reportId>");
  await api(`reports/${reportId}`, { method: "DELETE" });
  console.log(`Deleted report ${reportId}.`);
} else {
  console.log(
    'Commands: reports | send <uid> "message" [--days 14] | notices <uid> | resolve <reportId>',
  );
}
