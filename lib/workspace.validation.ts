import { z } from "zod";

const CoverImageSchema = z
    .string()
    .trim()
    .max(2048)
    .refine((value) => {
        if (!value) {
            return true;
        }

        try {
            const url = new URL(value);
            return (
                (url.protocol === "http:" || url.protocol === "https:") &&
                !url.username &&
                !url.password
            );
        } catch {
            return false;
        }
    }, "Enter a valid HTTP or HTTPS image URL")
    .transform((value) => value || null);

export const WorkspaceSettingsSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "Workspace name is required")
            .max(80, "Workspace name must be 80 characters or fewer")
            .refine(
                (name) => name.toLowerCase() !== "general",
                "General is reserved for unassigned notes"
            ),
        description: z
            .string()
            .trim()
            .max(500, "Description must be 500 characters or fewer"),
        color: z
            .string()
            .regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid color"),
        icon: z.enum(["folder", "code", "rocket", "lightbulb"]),
        coverImage: CoverImageSchema,
    })
    .strict();

export type WorkspaceSettingsInput = z.infer<
    typeof WorkspaceSettingsSchema
>;