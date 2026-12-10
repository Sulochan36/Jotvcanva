import type {
    CanvasViewport,
    NoteCardOverlay,
} from "@/components/workspaces/excalidraw-workspace.utils";

type Props = {
    cards: NoteCardOverlay[];
    viewport: CanvasViewport;
    containerBounds: { left: number; top: number } | null;
    onEdit: (card: NoteCardOverlay) => void;
};

export default function WorkspaceNoteCardOverlay({
    cards,
    viewport,
    containerBounds,
    onEdit,
}: Props) {
    return (
        <div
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
                    <article
                        key={card.id}
                        className="pointer-events-none absolute origin-top-left overflow-hidden rounded-lg border border-amber-300/60 bg-amber-100 p-4 text-zinc-900 shadow-xl"
                        style={{
                            left,
                            top,
                            width: card.width,
                            height: card.height,
                            transform: `scale(${viewport.zoom})`,
                        }}
                    >
                        <div className="mb-2 flex items-start justify-between gap-2">
                            <h3 className="line-clamp-2 text-sm font-bold">
                                {card.data.title}
                            </h3>
                            <button
                                type="button"
                                onClick={() => onEdit(card)}
                                className="pointer-events-auto shrink-0 rounded-md bg-amber-200 px-2 py-1 text-xs font-medium hover:bg-amber-300"
                                aria-label={`Edit note: ${card.data.title}`}
                            >
                                Edit
                            </button>
                        </div>
                        <p className="line-clamp-6 whitespace-pre-wrap break-words text-xs leading-5">
                            {card.data.content}
                        </p>
                    </article>
                );
            })}
        </div>
    );
}