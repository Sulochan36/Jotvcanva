import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type {
    WorkspaceCodeSnippetData,
    WorkspaceNoteCardData,
} from "@/lib/workspace-cards.validation";

type WorkspaceCanvasCardData = {
    jotcanvaNoteCard: WorkspaceNoteCardData;
    jotcanvaCodeSnippetCard: WorkspaceCodeSnippetData;
};

export async function updateWorkspaceCanvasCard<
    Key extends keyof WorkspaceCanvasCardData,
>(
    api: ExcalidrawImperativeAPI,
    elementId: string,
    customDataKey: Key,
    data: WorkspaceCanvasCardData[Key]
): Promise<void> {
    const elements = api.getSceneElements();
    const cardElement = elements.find((element) => element.id === elementId);

    if (!cardElement || cardElement.type !== "rectangle") {
        throw new Error("This card is no longer on the canvas.");
    }

    const { CaptureUpdateAction, newElementWith } =
        await import("@excalidraw/excalidraw");

    const updatedCardElement = newElementWith(cardElement, {
        customData: {
            ...(cardElement.customData ?? {}),
            [customDataKey]: data,
        },
    });

    api.updateScene({
        elements: elements.map((element) =>
            element.id === elementId ? updatedCardElement : element
        ),
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
}
