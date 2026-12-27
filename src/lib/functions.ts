/*
 * Calls an Edge Function of the backend and parses what it answers. A refusal
 * comes back as { "error": "<code>" } with an HTTP status: it is thrown as a
 * FunctionError carrying that code, which describeError turns into a message.
 * A reply of another shape carries the code http.<status> instead, and a call
 * that never got an answer is thrown as a network failure.
 */
import { FunctionsError } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase";
import { z } from "@/lib/zod";

type FunctionCall<Schema extends z.ZodType> = {
  name: string;
  body: Record<string, unknown>;
  schema: Schema;
};

const refusalSchema = z.object({ error: z.string().min(1) });

export class FunctionError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(`The function refused the call: ${code}`);
    this.name = "FunctionError";
    this.code = code;
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.clone().json();
  } catch {
    return null;
  }
}

async function refusalOf(error: unknown): Promise<unknown> {
  if (!(error instanceof FunctionsError)) return error;

  const { context }: { context: unknown } = error;
  if (!(context instanceof Response)) return new TypeError(error.message);

  const refusal = refusalSchema.safeParse(await readJson(context));
  return new FunctionError(
    refusal.success ? refusal.data.error : `http.${context.status}`,
  );
}

export async function invokeFunction<Schema extends z.ZodType>({
  name,
  body,
  schema,
}: FunctionCall<Schema>): Promise<z.infer<Schema>> {
  const { data, error } = await getSupabase().functions.invoke<unknown>(name, {
    body,
  });

  if (error) throw await refusalOf(error);

  return schema.parse(data);
}
