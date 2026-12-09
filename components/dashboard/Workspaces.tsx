import Link from "next/link";
import DashboardWorkspaceCard from "./DashboardWorkspaceCard";

type WorkspacesProps = {
    workspaces: {
        id: string;
        name: string;
        count: number;
    }[];
};

export default function Workspaces({
    workspaces,
}: WorkspacesProps) {
    return (
        <section>

            <div className="mb-5 flex items-center justify-between">

                <h2 className="text-3xl font-semibold">
                    Workspaces
                </h2>
                <Link
                    href="/dashboard/workspaces"
                    className="text-sm font-medium text-[#b4abff] hover:underline"
                >
                    View all
                </Link>

            </div>

            {workspaces.length === 0 ? (
                <Link
                    href="/dashboard/workspaces"
                    className="block rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-500 transition hover:border-[#b4abff]/40 hover:text-white"
                >
                    Create a workspace to start a project
                </Link>
            ) : (
                <div className="space-y-4">
                    {workspaces.map((workspace) => (
                        <DashboardWorkspaceCard
                            workspaceId={workspace.id}
                            key={workspace.id}
                            workspace={workspace.name}
                            count={workspace.count}
                        />
                    ))}
                </div>
            )}

        </section>
    );
}