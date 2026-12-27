/*
 * Calls an Edge Function of the backend and parses what it answers, so a
 * reply of an unexpected shape fails here rather than further in the app.
 */
import type { z } from "zod";

import { getSupabase } from "@/lib/supabase";

type FunctionCall<Schema extends z.ZodType> = {
  name: string;
  body: Record<string, unknown>;
  schema: Schema;
};

export async function invokeFunction<Schema extends z.ZodType>({
  name,
  body,
  schema,
}: FunctionCall<Schema>): Promise<z.infer<Schema>> {
  const { data, error } = await getSupabase().functions.invoke<unknown>(name, {
    body,
  });

  if (error) throw error;

  return schema.parse(data);
}
