import { z } from "zod";
import { LISTENING_DECADES, ZODIAC, minimumAge } from "./fields";

/** A city from the bundled GeoNames list (public/cities/). */
export const citySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(120),
  cc: z.string().length(2),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type City = z.infer<typeof citySchema>;

const text = (max: number) => z.string().trim().min(1, "Required").max(max);

const age = z.number({ error: "Enter an age" }).int().min(1).max(120);
const sign = z.enum(ZODIAC, { error: "Pick a star sign" });

/**
 * What a user submits. Locked forever once submitted.
 * Shared fields are identical on both twins' slides. "self*" is about me (I type it in);
 * "twin*" is what MY slide says about my twin — which is exactly my twin's "self*".
 */
export const cardInputSchema = z
  .object({
    artistA: text(120),
    artistB: text(120),
    listeningDecade: z
      .number()
      .int()
      .refine((n) => (LISTENING_DECADES as readonly number[]).includes(n), "Pick a decade"),
    // Optional: not in the v5 key. If given, also used to find pre-v5 (genre-hashed) cards.
    topGenre: z.string().trim().max(80).default(""),
    selfAge: age,
    selfStarSign: sign,
    selfCity: citySchema,
    twinAge: age,
    twinStarSign: sign,
    twinCity: citySchema,
    displayName: z.string().trim().max(40).optional(),
  })
  .refine((c) => c.selfAge >= minimumAge(c.selfCity.cc), {
    path: ["selfAge"],
    message: "Too young",
  });
export type CardInput = z.infer<typeof cardInputSchema>;

/** What the "Your audio twin is close to …" slide says about the twin. Display-only for now. */
export type TwinFacts = {
  age?: number;
  starSign?: (typeof ZODIAC)[number];
  listens?: string; // e.g. "Afternoon"
  joined?: string; // e.g. "October 2024"
};

export type OcrField =
  | "artistA"
  | "artistB"
  | "listeningDecade"
  | "topGenre"
  | "twinCityText"
  | "twinAge"
  | "twinStarSign"
  | "twinListens"
  | "twinJoined";

/** Fields read from one or more Wrapped screenshots, with 0–1 confidence per field found. */
export type OcrResult = {
  fields: Partial<Pick<CardInput, "artistA" | "artistB" | "listeningDecade" | "topGenre">> & {
    twinCityText?: string;
    twin?: TwinFacts;
  };
  confidence: Partial<Record<OcrField, number>>;
  rawText: string;
};
