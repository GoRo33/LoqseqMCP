import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const uuidSchema = z
  .string()
  .regex(UUID_REGEX, "Must be a valid UUID");

export const pageNameSchema = z
  .string()
  .min(1, "Page name cannot be empty")
  .max(255, "Page name too long");

export const blockContentSchema = z
  .string()
  .min(1, "Block content cannot be empty")
  .max(100_000, "Block content too long");

export const searchQuerySchema = z
  .string()
  .min(1, "Search query cannot be empty")
  .max(500, "Search query too long");

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(1000).default(100),
  offset: z.number().int().min(0).default(0),
});

export const movePositionSchema = z.enum(["before", "after"]);

export const datalogQuerySchema = z
  .string()
  .min(1, "Query cannot be empty")
  .max(5000, "Query too long")
  .refine(
    (q) => {
      const trimmed = q.trim();
      return trimmed.startsWith("[:find") || trimmed.startsWith("(");
    },
    "Datalog query must start with '[:find' or '('",
  );
