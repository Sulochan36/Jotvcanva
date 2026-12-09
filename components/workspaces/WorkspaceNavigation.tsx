"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, LayoutDashboard, Settings, Link2 } from "lucide-react";

type WorkspaceNavigationProps = {
    workspaceId: string;
};

export default function WorkspaceNavigation({
    workspaceId,
}: WorkspaceNavigationProps) {
    const pathname = usePathname();
    const basePath = `/dashboard/workspaces/${workspaceId}`;
    const items = [
        { label: "Canvas", href: basePath, icon: LayoutDashboard },
        { label: "README", href: `${basePath}/readme`, icon: BookOpen },
        { label: "Notes", href: `${basePath}/notes`, icon: FileText },
        { label: "Resources", href: `${basePath}/resources`, icon: Link2 },
        { label: "Settings", href: `${basePath}/settings`, icon: Settings },
    ];

    return (
        <nav className="mb-8 flex gap-2 overflow-x-auto border-b border-white/10">
            {items.map(({ label, href, icon: Icon }) => {
                const active =
                    label === "Canvas"
                        ? pathname === href
                        : pathname === href || pathname.startsWith(`${href}/`);

                return (
                    <Link
                        key={label}
                        href={href}
                        className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm transition ${
                            active
                                ? "border-[#b4abff] text-white"
                                : "border-transparent text-zinc-500 hover:text-zinc-200"
                        }`}
                    >
                        <Icon size={16} />
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
