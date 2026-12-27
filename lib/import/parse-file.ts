import { editorExtensions } from "@/lib/editor/extensions";
import { MAX_CONTENT_BYTES, normalizeDocumentTitle } from "@/lib/validation";

export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_IMPORT_EXTENSIONS = ["txt", "md", "docx"] as const;

export type ImportExtension = (typeof ALLOWED_IMPORT_EXTENSIONS)[number];

export type ParsedImportDocument = {
  title: string;
  content: Record<string, unknown>;
};

export function getImportExtension(fileName: string): ImportExtension | null {
  const match = /\.([^.]+)$/.exec(fileName.trim().toLowerCase());
  if (!match) {
    return null;
  }
  const ext = match[1];
  if (ext === "txt" || ext === "md" || ext === "docx") {
    return ext;
  }
  return null;
}

export function titleFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  return normalizeDocumentTitle(base);
}

export function validateImportFileMeta(file: {
  name: string;
  size: number;
}): ImportExtension {
  const ext = getImportExtension(file.name);
  if (!ext) {
    throw new Error(
      "That file type isn't supported. Choose a .txt, .md or .docx file."
    );
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    throw new Error("That file is over 2 MB. Choose a smaller file.");
  }
  if (file.size === 0) {
    throw new Error("That file is empty. Choose a file with text to import.");
  }
  return ext;
}

export function buildTxtDocument(rawText: string): Record<string, unknown> {
  const normalized = rawText.replace(/\r\n?/g, "\n");
  if (normalized.trim().length === 0) {
    throw new Error("That file is empty. Choose a file with text to import.");
  }

  const lines = normalized.split("\n");
  const contentNodes = lines.map((line) =>
    line.length > 0
      ? { type: "paragraph", content: [{ type: "text", text: line }] }
      : { type: "paragraph" }
  );

  return {
    type: "doc",
    content: contentNodes,
  };
}

export function stripUnsafeHtmlTags(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "");
}

function hasAnyTextContent(node: unknown): boolean {
  if (!node || typeof node !== "object") {
    return false;
  }
  const record = node as Record<string, unknown>;
  if (record.type === "text" && typeof record.text === "string") {
    return record.text.trim().length > 0;
  }
  if (Array.isArray(record.content)) {
    return record.content.some((child) => hasAnyTextContent(child));
  }
  return false;
}

export function enforceContentSizeLimit(content: Record<string, unknown>): void {
  const byteLength = new TextEncoder().encode(JSON.stringify(content)).byteLength;
  if (byteLength > MAX_CONTENT_BYTES) {
    throw new Error(
      "The imported document is larger than the 1 MB content limit. Try a smaller file."
    );
  }
}

export async function parseImportedFile(
  file: File
): Promise<ParsedImportDocument> {
  const ext = validateImportFileMeta(file);
  const title = titleFromFileName(file.name);

  let content: Record<string, unknown>;

  if (ext === "txt") {
    const rawText = await file.text();
    content = buildTxtDocument(rawText);
  } else if (ext === "md") {
    const rawMd = await file.text();
    if (rawMd.trim().length === 0) {
      throw new Error("That file is empty. Choose a file with text to import.");
    }
    const [{ marked }, { generateJSON }] = await Promise.all([
      import("marked"),
      import("@tiptap/html"),
    ]);
    const rawHtml = marked.parse(rawMd, { async: false });
    const cleanHtml = stripUnsafeHtmlTags(rawHtml);
    content = generateJSON(cleanHtml, editorExtensions) as Record<
      string,
      unknown
    >;
    if (!hasAnyTextContent(content)) {
      throw new Error(
        "That file didn't contain readable text after import. Choose another file."
      );
    }
  } else {
    const arrayBuffer = await file.arrayBuffer();
    const [mammothModule, { generateJSON }] = await Promise.all([
      import("mammoth"),
      import("@tiptap/html"),
    ]);
    const mammoth = mammothModule.default ?? mammothModule;

    let rawHtml = "";
    try {
      const result = await mammoth.convertToHtml({ arrayBuffer });
      rawHtml = result.value;
    } catch {
      throw new Error(
        "That .docx file couldn't be read. Try a valid .docx file."
      );
    }

    if (rawHtml.trim().length === 0) {
      throw new Error("That file is empty. Choose a file with text to import.");
    }

    const cleanHtml = stripUnsafeHtmlTags(rawHtml);
    content = generateJSON(cleanHtml, editorExtensions) as Record<
      string,
      unknown
    >;
    if (!hasAnyTextContent(content)) {
      throw new Error(
        "That .docx file didn't contain readable text after import."
      );
    }
  }

  enforceContentSizeLimit(content);

  return { title, content };
}
