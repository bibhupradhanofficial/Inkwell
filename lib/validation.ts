import { z } from "zod";

export const MAX_TITLE_LENGTH = 120;
export const MAX_CONTENT_BYTES = 1024 * 1024; // 1 MB

export const DEFAULT_DOCUMENT_TITLE = "Untitled document";

export const DEFAULT_DOCUMENT_CONTENT: Record<string, unknown> = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export const documentIdSchema = z.string().uuid("Invalid document id.");

export const userIdSchema = z.string().uuid("Invalid user id.");

export const createShareSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  role: z.enum(["editor", "viewer"]).optional().default("editor"),
});

export type CreateShareInput = z.infer<typeof createShareSchema>;

export const titleSchema = z
  .string()
  .trim()
  .min(1, "Title must be between 1 and 120 characters.")
  .max(MAX_TITLE_LENGTH, "Title must be between 1 and 120 characters.");

export const tiptapDocSchema = z
  .record(z.string(), z.unknown())
  .refine((val) => val.type === "doc", {
    message: "Content root node must be 'doc'.",
  })
  .refine(
    (val) =>
      new TextEncoder().encode(JSON.stringify(val)).byteLength <=
      MAX_CONTENT_BYTES,
    {
      message: "Document content exceeds the 1 MB limit.",
    }
  );

export const createDocumentSchema = z.object({
  title: titleSchema.optional(),
  content: tiptapDocSchema.optional(),
});

export const updateDocumentSchema = z
  .object({
    version: z.number().int().positive("Version must be a positive integer."),
    title: titleSchema.optional(),
    content: tiptapDocSchema.optional(),
  })
  .refine((val) => val.title !== undefined || val.content !== undefined, {
    message: "Provide a title or content to update.",
  });

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;

export function normalizeDocumentTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return DEFAULT_DOCUMENT_TITLE;
  }
  return trimmed.slice(0, MAX_TITLE_LENGTH);
}
