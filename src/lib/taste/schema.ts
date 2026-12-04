import { z } from "zod";
import { exactKey } from "./score";

const text = (max: number) => z.string().trim().min(1, "Required").max(max);

export const tasteInputSchema = z
  .object({
    topArtists: z.array(text(120)).length(5),
    songs: z
      .array(z.object({ title: text(160), artists: z.array(text(120)).min(1).max(4) }))
      .length(5),
    want: z.enum(["one", "groups", "both"]),
  })
  .transform((input, ctx) => {
    const key = exactKey(input.topArtists);
    if (key === null) {
      ctx.addIssue({
        code: "custom",
        path: ["topArtists"],
        message: "Enter five distinct artists",
      });
      return z.NEVER;
    }
    return { ...input, exactKey: key };
  });

export type TasteInput = z.input<typeof tasteInputSchema>;
export type TasteInputParsed = z.output<typeof tasteInputSchema>;
