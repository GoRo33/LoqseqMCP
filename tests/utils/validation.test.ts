import { describe, expect, it } from "vitest";
import {
  uuidSchema,
  pageNameSchema,
  blockContentSchema,
  searchQuerySchema,
  dateSchema,
  datalogQuerySchema,
} from "../../src/utils/validation.js";

describe("Validation Schemas", () => {
  describe("uuidSchema", () => {
    it("accepts valid UUIDs", () => {
      expect(uuidSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success).toBe(true);
      expect(uuidSchema.safeParse("ABCDEF00-1234-5678-9ABC-DEF012345678").success).toBe(true);
    });

    it("rejects invalid UUIDs", () => {
      expect(uuidSchema.safeParse("not-a-uuid").success).toBe(false);
      expect(uuidSchema.safeParse("").success).toBe(false);
      expect(uuidSchema.safeParse("550e8400-e29b-41d4-a716").success).toBe(false);
    });
  });

  describe("pageNameSchema", () => {
    it("accepts valid page names", () => {
      expect(pageNameSchema.safeParse("My Page").success).toBe(true);
      expect(pageNameSchema.safeParse("a").success).toBe(true);
    });

    it("rejects empty or too-long names", () => {
      expect(pageNameSchema.safeParse("").success).toBe(false);
      expect(pageNameSchema.safeParse("x".repeat(256)).success).toBe(false);
    });
  });

  describe("blockContentSchema", () => {
    it("accepts valid content", () => {
      expect(blockContentSchema.safeParse("Hello world").success).toBe(true);
    });

    it("rejects empty content", () => {
      expect(blockContentSchema.safeParse("").success).toBe(false);
    });
  });

  describe("searchQuerySchema", () => {
    it("accepts valid queries", () => {
      expect(searchQuerySchema.safeParse("search term").success).toBe(true);
    });

    it("rejects empty or too-long queries", () => {
      expect(searchQuerySchema.safeParse("").success).toBe(false);
      expect(searchQuerySchema.safeParse("x".repeat(501)).success).toBe(false);
    });
  });

  describe("dateSchema", () => {
    it("accepts YYYY-MM-DD format", () => {
      expect(dateSchema.safeParse("2024-01-15").success).toBe(true);
      expect(dateSchema.safeParse("2024-12-31").success).toBe(true);
    });

    it("rejects other formats", () => {
      expect(dateSchema.safeParse("01/15/2024").success).toBe(false);
      expect(dateSchema.safeParse("2024-1-5").success).toBe(false);
      expect(dateSchema.safeParse("not-a-date").success).toBe(false);
    });
  });

  describe("datalogQuerySchema", () => {
    it("accepts valid Datalog queries", () => {
      expect(
        datalogQuerySchema.safeParse('[:find ?e :where [?e :block/name "test"]]').success,
      ).toBe(true);
    });

    it("rejects queries not starting with [:find or (", () => {
      expect(datalogQuerySchema.safeParse("SELECT * FROM blocks").success).toBe(false);
    });

    it("rejects empty queries", () => {
      expect(datalogQuerySchema.safeParse("").success).toBe(false);
    });
  });
});
