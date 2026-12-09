import { z } from "zod";
import { UrlPreviewMetadataSchema } from "@/lib/url-preview.validation";

const MAX_SCENE_ELEMENTS = 5_000;

const ExcalidrawElementSchema = z
    .object({
        id: z.string().min(1),
        type: z.enum([
            "rectangle",
            "diamond",
            "ellipse",
            "text",
            "line",
            "arrow",
            "freedraw",
            "image",
            "frame",
            "magicframe",
            "iframe",
            "embeddable",
        ]),
        x: z.number().finite(),
        y: z.number().finite(),
        width: z.number().finite(),
        height: z.number().finite(),
        customData: z.record(z.string(), z.unknown()).optional(),
    })
    .passthrough();

const WorkspaceCanvasAppStateSchema = z
    .object({
        viewBackgroundColor: z.string().max(64).optional(),
        gridSize: z.number().finite().positive().nullable().optional(),
        gridModeEnabled: z.boolean().optional(),
        objectsSnapModeEnabled: z.boolean().optional(),
        zenModeEnabled: z.boolean().optional(),
        theme: z.enum(["light", "dark"]).optional(),
        scrollX: z.number().finite().optional(),
        scrollY: z.number().finite().optional(),
        zoom: z
            .object({
                value: z.number().finite().positive(),
            })
            .strict()
            .optional(),
    })
    .strict();

export const ExcalidrawSceneSaveSchema = z
    .object({
        elements: z.array(ExcalidrawElementSchema).max(MAX_SCENE_ELEMENTS),
        appState: WorkspaceCanvasAppStateSchema,
        version: z.number().int().nonnegative(),
    })
    .strict()
    .superRefine((scene, context) => {
        scene.elements.forEach((element, index) => {
            if (element.type === "image") {
                context.addIssue({
                    code: "custom",
                    path: ["elements", index, "type"],
                    message: "Image elements cannot be saved until image storage is implemented",
                });
            }

            const urlCardMetadata = element.customData?.jotcanvaUrlCard;

            if (
                urlCardMetadata !== undefined &&
                !UrlPreviewMetadataSchema.safeParse(urlCardMetadata).success
            ) {
                context.addIssue({
                    code: "custom",
                    path: ["elements", index, "customData", "jotcanvaUrlCard"],
                    message: "URL card metadata is invalid",
                });
            }
        });
    });

export type ExcalidrawSceneSave = z.infer<typeof ExcalidrawSceneSaveSchema>;