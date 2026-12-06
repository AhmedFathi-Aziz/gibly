import { z } from "zod";

export const authUserIdSchema = z.string().trim().min(1).max(128);

