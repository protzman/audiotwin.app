/**
 * A write batch sent through Firestore's REST API instead of the SDK's stream.
 *
 * Why: lock-in probes several pair slots with writes the rules reject. The SDK closes and reopens
 * its write stream after every rejected write, so those probes ran one reconnect at a time
 * (~9 s on a phone). Plain HTTPS requests run in parallel and a rejection costs nothing extra.
 * Same interface as the SDK's WriteBatch subset submit.ts uses, so the matching logic is shared.
 */
import { getToken } from "firebase/app-check";
import { serverTimestamp, type DocumentReference } from "firebase/firestore";
import { auth, useEmulators } from "@/lib/firebase";
import { appCheck } from "@/lib/db";

type Data = Record<string, unknown>;
type Value = Record<string, unknown>;

const SERVER_TS = serverTimestamp();
const isServerTs = (v: unknown) =>
  !!v && typeof v === "object" && "isEqual" in v && SERVER_TS.isEqual(v as typeof SERVER_TS);

const project = import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "demo-audiotwin";
const root = `projects/${project}/databases/(default)/documents`;
const endpoint = useEmulators
  ? `http://127.0.0.1:8080/v1/${root}:commit`
  : `https://firestore.googleapis.com/v1/${root}:commit`;

/** JS value → Firestore REST value, encoded the way the SDK encodes it. */
function encode(v: unknown): Value {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "number")
    return Number.isSafeInteger(v) && !Object.is(v, -0)
      ? { integerValue: String(v) }
      : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  if (typeof v === "object") return { mapValue: { fields: encodeFields(v as Data).fields } };
  throw new Error(`restBatch: can't encode ${typeof v}`);
}

/** Split out server timestamps (sent as transforms) from plain fields. */
function encodeFields(data: Data) {
  const fields: Record<string, Value> = {};
  const transforms: { fieldPath: string; setToServerValue: "REQUEST_TIME" }[] = [];
  for (const [k, v] of Object.entries(data)) {
    if (isServerTs(v)) transforms.push({ fieldPath: k, setToServerValue: "REQUEST_TIME" });
    else fields[k] = encode(v);
  }
  return { fields, transforms };
}

/** REST status → the SDK's error codes, so submit.ts classifies rejections the same way. */
const CODES: Record<string, string> = {
  PERMISSION_DENIED: "permission-denied",
  NOT_FOUND: "not-found",
  FAILED_PRECONDITION: "failed-precondition",
  ABORTED: "aborted",
  ALREADY_EXISTS: "already-exists",
  UNAUTHENTICATED: "unauthenticated",
  INVALID_ARGUMENT: "invalid-argument",
  UNAVAILABLE: "unavailable",
};

export class RestWriteError extends Error {
  code: string;
  constructor(code: string) {
    super(`restBatch: ${code}`);
    this.code = code;
  }
}

async function headers() {
  const user = auth.currentUser;
  if (!user) throw new RestWriteError("unauthenticated");
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${await user.getIdToken()}`,
  };
  if (appCheck) {
    try {
      h["X-Firebase-AppCheck"] = (await getToken(appCheck)).token;
    } catch {
      // Not enforced yet; the request still goes through without it.
    }
  }
  return h;
}

export function restBatch() {
  const writes: unknown[] = [];
  const name = (ref: DocumentReference) => `${root}/${ref.path}`;
  const batch = {
    /** Full overwrite, like the SDK's set() without merge. */
    set(ref: DocumentReference, data: Data) {
      const { fields, transforms } = encodeFields(data);
      writes.push({
        update: { name: name(ref), fields },
        ...(transforms.length && { updateTransforms: transforms }),
      });
      return batch;
    },
    /** Field update on an existing document, like the SDK's update(). */
    update(ref: DocumentReference, data: Data) {
      const { fields, transforms } = encodeFields(data);
      writes.push({
        update: { name: name(ref), fields },
        updateMask: { fieldPaths: Object.keys(fields) },
        currentDocument: { exists: true },
        ...(transforms.length && { updateTransforms: transforms }),
      });
      return batch;
    },
    async commit() {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: await headers(),
        body: JSON.stringify({ writes }),
      });
      if (res.ok) return;
      const status = (
        (await res.json().catch(() => null)) as { error?: { status?: string } } | null
      )?.error?.status;
      throw new RestWriteError(CODES[status ?? ""] ?? "unknown");
    },
  };
  return batch;
}
