import { z } from "zod";
import { MESSAGE_MAX } from "@/lib/match/types";

export const messageBodySchema = z.string().trim().min(1).max(MESSAGE_MAX);
export const reportReasonSchema = z.string().trim().min(1).max(500);
