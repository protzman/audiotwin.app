import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./db";
import { PREVIEW, onPreviewDoc } from "./preview";
import type { PairDoc, UserDoc } from "./match/types";

type Live<T> = { data: T | null; loading: boolean; error: Error | null };

/** Subscribe to a single Firestore document. `path` null = idle. */
export function useLiveDoc<T>(path: string | null): Live<T> {
  const [state, setState] = useState<Live<T> & { path: string | null }>({
    data: null,
    loading: !!path,
    error: null,
    path,
  });

  useEffect(() => {
    if (!path) return;
    if (PREVIEW)
      return onPreviewDoc(path, (data, error) =>
        setState({ data: (data as T) ?? null, loading: false, error: error ?? null, path }),
      );
    return onSnapshot(
      doc(db, path),
      { includeMetadataChanges: true },
      (snap) => {
        // The offline cache may not have a doc we just wrote elsewhere (e.g. right after submit).
        // Treat "missing, from cache" as still loading so pages don't redirect on a stale answer.
        if (!snap.exists() && snap.metadata.fromCache) return;
        setState({
          data: snap.exists() ? (snap.data() as T) : null,
          loading: false,
          error: null,
          path,
        });
      },
      (error) => setState({ data: null, loading: false, error, path }),
    );
  }, [path]);

  // Ignore results that belong to a previous path.
  if (state.path !== path) return { data: null, loading: !!path, error: null };
  return state;
}

export const useUserCard = (uid: string | null | undefined) =>
  useLiveDoc<UserDoc>(uid ? `users/${uid}` : null);

export const usePair = (pairKey: string | null | undefined) =>
  useLiveDoc<PairDoc>(pairKey ? `pairs/${pairKey}` : null);
