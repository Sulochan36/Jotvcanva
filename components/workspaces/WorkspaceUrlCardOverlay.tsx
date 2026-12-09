import type {
    CanvasViewport,
    UrlCardOverlay,
} from "@/components/workspaces/excalidraw-workspace.utils";

type Props = {
    cards: UrlCardOverlay[];
    viewport: CanvasViewport;
    containerBounds: { left: number; top: number } | null;
};

export default function WorkspaceUrlCardOverlay({
    cards,
    viewport,
    containerBounds,
}: Props) {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        >
            {cards.map((card) => {
                const left =
                    (card.x + viewport.scrollX) * viewport.zoom +
                    viewport.offsetLeft -
                    (containerBounds?.left ?? viewport.offsetLeft);

                const top =
                    (card.y + viewport.scrollY) * viewport.zoom +
                    viewport.offsetTop -
                    (containerBounds?.top ?? viewport.offsetTop);

                return (
                    <div
                        key={card.id}
                        className="absolute origin-top-left overflow-hidden rounded-lg border border-violet-400/70 bg-zinc-900 shadow-xl"
                        style={{
                            left,
                            top,
                            width: card.width,
                            height: card.height,
                            transform: `scale(${viewport.zoom})`,
                        }}
                    >
                        <div className="h-[58%] overflow-hidden bg-zinc-800">
                            {card.metadata.imageUrl ? (
                                <img
                                    src={card.metadata.imageUrl}
                                    alt=""
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-sm text-zinc-400">
                                    No preview image
                                </div>
                            )}
                        </div>

                        <div className="space-y-1 p-3">
                            <p className="line-clamp-2 text-sm font-semibold text-white">
                                {card.metadata.title}
                            </p>
                            <p className="truncate text-xs text-zinc-400">
                                {card.metadata.siteName ?? card.metadata.url}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
