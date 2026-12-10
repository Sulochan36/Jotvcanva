import Link from "next/link";
import type { WorkspaceUrlResource } from "@/lib/workspace-canvas.data";

type Props = {
    resources: WorkspaceUrlResource[];
    workspaceId: string;
};

export default function WorkspaceResourcesList({
    resources,
    workspaceId,
}: Props) {
    if (resources.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
                <p className="text-zinc-300">No URL resources saved yet.</p>
                <p className="mt-2 text-sm text-zinc-500">
                    Add a URL card from the workspace canvas to see it here.
                </p>
                <Link
                    href={`/dashboard/workspaces/${encodeURIComponent(workspaceId)}`}
                    className="mt-5 inline-block rounded-xl bg-[#b4abff] px-4 py-2 text-sm font-medium text-black hover:opacity-90"
                >
                    Go to canvas
                </Link>
            </div>
        );
    }

    return (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {resources.map((resource) => (
                <article
                    key={resource.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#111111]"
                >
                    {resource.imageUrl ? (
                        <img
                            src={resource.imageUrl}
                            alt=""
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-44 w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-44 items-center justify-center bg-white/5 text-sm text-zinc-500">
                            No preview image
                        </div>
                    )}

                    <div className="space-y-3 p-5">
                        <p className="text-xs uppercase tracking-wide text-violet-300">
                            {resource.siteName ?? new URL(resource.url).hostname}
                        </p>
                        <h3 className="line-clamp-2 font-semibold text-white">
                            {resource.title}
                        </h3>
                        {resource.description && (
                            <p className="line-clamp-3 text-sm text-zinc-400">
                                {resource.description}
                            </p>
                        )}
                        <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block text-sm text-violet-300 hover:underline"
                        >
                            Open source
                        </a>
                    </div>
                </article>
            ))}
        </div>
    );
}