import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { TONES } from "./ai-types";
import { buildPlan, summariseMeeting, writeEmail } from "./ai.server";

// Length caps keep one request from sending an unbounded amount of text to the AI.
const short = z.string().trim().max(300);
const today = z.string().trim().min(1).max(60);

export const generateEmail = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        recipient: short.min(1),
        subject: short,
        purpose: z.string().trim().min(1).max(1000),
        details: z.string().trim().max(6000),
        tone: z.enum(TONES),
        previousBody: z.string().max(8000),
      })
      .parse(d),
  )
  .handler(({ data }) => writeEmail(data));

export const summariseNotes = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ notes: z.string().trim().min(20).max(40000), today }).parse(d),
  )
  .handler(({ data }) => summariseMeeting(data));

export const planTasks = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        today,
        horizon: z.enum(["Daily", "Weekly"]),
        hours: z.string().trim().max(60),
        tasks: z
          .array(
            z.object({
              title: short.min(1),
              deadline: z.string().trim().max(20),
              priority: z.enum(["High", "Medium", "Low"]),
            }),
          )
          .min(1)
          .max(40),
      })
      .parse(d),
  )
  .handler(({ data }) => buildPlan(data));
