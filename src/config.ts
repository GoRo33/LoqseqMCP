import { z } from "zod";

const configSchema = z.object({
  apiUrl: z
    .string()
    .url()
    .default("http://localhost:12315"),
  apiToken: z
    .string()
    .min(1, "LOGSEQ_API_TOKEN is required"),
  requestTimeout: z
    .number()
    .int()
    .positive()
    .default(30_000),
});

export type Config = z.infer<typeof configSchema>;

export function loadConfig(): Config {
  const result = configSchema.safeParse({
    apiUrl: process.env["LOGSEQ_API_URL"],
    apiToken: process.env["LOGSEQ_API_TOKEN"],
    requestTimeout: process.env["LOGSEQ_REQUEST_TIMEOUT"]
      ? Number(process.env["LOGSEQ_REQUEST_TIMEOUT"])
      : undefined,
  });

  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid configuration:\n${issues}`);
  }

  return result.data;
}
