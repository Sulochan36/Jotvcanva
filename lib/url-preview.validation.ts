import { z } from "zod";

const HttpUrlSchema = z
    .string()
    .trim()
    .min(1)
    .max(2048)
    .url()
    .refine((value) => {
        const url = new URL(value);

        return (
            (url.protocol === "http:" || url.protocol === "https:") &&
            !url.username &&
            !url.password
        );
    }, "Enter an HTTP or HTTPS URL without login details");

export const UrlPreviewRequestSchema = z
    .object({
        url: HttpUrlSchema,
    })
    .strict();

export const UrlPreviewMetadataSchema = z
    .object({
        url: HttpUrlSchema,
        title: z.string().trim().min(1).max(300),
        description: z.string().trim().max(1200).nullable(),
        siteName: z.string().trim().max(200).nullable(),
        imageUrl: HttpUrlSchema.nullable(),
    })
    .strict();

export type UrlPreviewRequest = z.infer<typeof UrlPreviewRequestSchema>;
export type UrlPreviewMetadata = z.infer<typeof UrlPreviewMetadataSchema>;