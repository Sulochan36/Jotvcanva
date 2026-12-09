import { auth } from "@clerk/nextjs/server";
import HeroBanner from "@/components/dashboard/HeroBanner";
import Workspaces from "@/components/dashboard/Workspaces";
import PopularTags from "@/components/dashboard/PopularTags";
import StatsGrid from "@/components/dashboard/StatsGrid";
import RecentNotes from "@/components/dashboard/RecentNotes";
import { getDashboardOverviewData } from "@/lib/workspace.data";

export default async function DashboardPage() {
    const { userId } = await auth();

    if (!userId) {
        return <div>Unauthorized</div>;
    }

    // The data layer owns queries; this page only prepares the view.
    const overview = await getDashboardOverviewData(userId);

    return (
        <div className="space-y-10">
            <HeroBanner />

            <StatsGrid
                totalNotes={overview.totalNotes}
                favorites={overview.favorites}
                archived={overview.archived}
                workspaces={overview.workspaceCount}
            />

            <div className="grid gap-10 xl:grid-cols-[2.2fr_1fr]">
                <RecentNotes notes={overview.recentNotes} />

                <div className="space-y-6">
                    <Workspaces workspaces={overview.workspaces} />
                    <PopularTags tags={overview.tags} />
                </div>
            </div>
        </div>
    );
}
