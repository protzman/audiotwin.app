import { z } from "zod";
import { LISTENING_DECADES, ZODIAC } from "./fields";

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

/** What a user submits from their Audio Twin slide. Locked forever once submitted. */
export const cardInputSchema = z.object({
  artistA: text(120),
  artistB: text(120),
  listeningDecade: z
    .number()
    .int()
    .refine((n) => (LISTENING_DECADES as readonly number[]).includes(n), "Pick a decade"),
  topGenre: text(80),
  starSign: z.enum(ZODIAC).optional(),
  joinYear: z.number().int().min(2006).max(2026).optional(),
  selfCity: citySchema,
  twinCity: citySchema,
  displayName: z.string().trim().max(40).optional(),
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
