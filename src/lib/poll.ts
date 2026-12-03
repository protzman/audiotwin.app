import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { track } from "@/lib/analytics";
import { db } from "@/lib/db";
import { locale } from "@/lib/i18n";
import { PREVIEW } from "@/lib/preview";

/**
 * The "how should we match you?" poll shown on the waiting page. One answer per account at
 * matchPoll/{uid}; sending again replaces it. Only its author can read it (see firestore.rules);
 * we read the results in the Firebase console.
 */
export const MATCH_OPTIONS = ["artists5", "mix", "songs3"] as const;
export const GROUP_OPTIONS = ["one", "small", "medium", "large"] as const;
export const IDEA_MAX = 200;

export type MatchOption = (typeof MATCH_OPTIONS)[number];
export type GroupOption = (typeof GROUP_OPTIONS)[number];

/** localStorage: "voted" once answered, "seen" once the poll has opened by itself. */
export const POLL_KEY = "audiotwin-poll:matching-v1";

export async function sendPollVote(
  uid: string,
  vote: { match: MatchOption; groupSize: GroupOption; idea: string },
) {
  const idea = vote.idea.trim().slice(0, IDEA_MAX);
  if (!PREVIEW)
    await setDoc(doc(db, "matchPoll", uid), {
      match: vote.match,
      groupSize: vote.groupSize,
      idea,
      locale,
      createdAt: serverTimestamp(),
    });
  localStorage.setItem(POLL_KEY, "voted");
  track("poll_vote", { match: vote.match, group_size: vote.groupSize, has_idea: !!idea });
}
