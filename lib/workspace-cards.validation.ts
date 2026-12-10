import { z } from "zod";

export const WorkspaceNoteCardSchema = z
    .object({
        title: z.string().trim().min(1).max(160),
        content: z
            .string()
            .min(1)
            .max(10_000)
            .refine((value) => value.trim().length > 0),
    })
    .strict();

export type WorkspaceNoteCardData = z.infer<
    typeof WorkspaceNoteCardSchema
>;

export const WORKSPACE_CODE_LANGUAGES = [
    "Bash",
    "CSS",
    "C#",
    "Go",
    "HTML",
    "Java",
    "JavaScript",
    "JSON",
    "JSX",
    "Markdown",
    "Python",
    "Rust",
    "SQL",
    "TSX",
    "TypeScript",
    "Plain text",
] as const;

export const WorkspaceCodeSnippetSchema = z
    .object({
        title: z.string().trim().min(1).max(160),
        language: z.enum(WORKSPACE_CODE_LANGUAGES),
        code: z
            .string()
            .max(20_000)
            .refine((value) => value.trim().length > 0),
    })
    .strict();

export type WorkspaceCodeSnippetData = z.infer<
    typeof WorkspaceCodeSnippetSchema
>;