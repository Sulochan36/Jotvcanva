import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

type CardInput = {
    title: string;
    subtitle: string;
    customData: Record<string, unknown>;
    width: number;
    height: number;
    link?: string;
};

export async function insertWorkspaceCanvasCard(
    api: ExcalidrawImperativeAPI,
    card: CardInput
) {
    const { CaptureUpdateAction, convertToExcalidrawElements } =
        await import("@excalidraw/excalidraw");

    const currentElements = api.getSceneElements();
    const rightEdge = currentElements.reduce(
        (right, element) =>
            Math.max(right, element.x + Math.max(element.width, 0)),
        100
    );

    const cardElements = convertToExcalidrawElements([
        {
            type: "rectangle",
            x: rightEdge + 60,
            y: 100,
            width: card.width,
            height: card.height,
            backgroundColor: "#27272a",
            fillStyle: "solid",
            strokeColor: "#a78bfa",
            strokeWidth: 1,
            roughness: 0,
            link: card.link,
            customData: card.customData,
            label: {
                text: `${card.title}\n${card.subtitle}`,
                fontSize: 16,
            },
        },
    ]);

    api.updateScene({
        elements: [...currentElements, ...cardElements],
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    api.scrollToContent(cardElements, {
        fitToViewport: true,
        animate: true,
    });
}