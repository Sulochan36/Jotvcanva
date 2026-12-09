import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const { connectDB } = await import("../lib/db.ts");
const uri = process.env.MONGODB_URI;
const applyChanges = process.argv.includes("--apply");
const generalName = "General";

if (!uri) {
    throw new Error("MONGODB_URI must be set in the environment or .env file");
}

const compoundKey = (userId, name) => `${userId}\u0000${name}`;

try {
    await connectDB();

    const workspaces = mongoose.connection.collection("workspaces");
    const notes = mongoose.connection.collection("notes");
    const workspaceDocuments = await workspaces.find({}).toArray();
    const workspaceById = new Map(
        workspaceDocuments.map((workspace) => [
            workspace._id.toString(),
            workspace,
        ])
    );
    const workspaceByOwnerAndName = new Map();

    workspaceDocuments
        .filter(
            (workspace) =>
                typeof workspace.userId === "string" &&
                typeof workspace.name === "string"
        )
        .sort((left, right) => {
            const leftDate = left.createdAt?.getTime?.() ?? 0;
            const rightDate = right.createdAt?.getTime?.() ?? 0;
            return leftDate - rightDate || left._id.toString().localeCompare(right._id.toString());
        })
        .forEach((workspace) => {
            const key = compoundKey(workspace.userId, workspace.name);
            if (!workspaceByOwnerAndName.has(key)) {
                workspaceByOwnerAndName.set(key, workspace);
            }
        });

    const noteDocuments = await notes
        .find({}, { projection: { userId: 1, workspace: 1, workspaceId: 1 } })
        .toArray();
    const missingWorkspaceNames = new Map();
    const mappingCounts = new Map();
    let existingReferences = 0;
    let generalNotes = 0;

    for (const note of noteDocuments) {
        if (typeof note.userId !== "string" || !note.userId) {
            throw new Error(`Note ${note._id} has no valid userId`);
        }

        if (note.workspaceId) {
            const referencedWorkspace = workspaceById.get(
                note.workspaceId.toString()
            );
            if (
                !referencedWorkspace ||
                referencedWorkspace.userId !== note.userId
            ) {
                throw new Error(
                    `Note ${note._id} references a missing or unowned workspace`
                );
            }
            existingReferences += 1;
            continue;
        }

        const name =
            typeof note.workspace === "string" && note.workspace.trim()
                ? note.workspace
                : generalName;

        if (name === generalName) {
            generalNotes += 1;
            continue;
        }

        const key = compoundKey(note.userId, name);
        const existingCount = mappingCounts.get(name) ?? 0;
        mappingCounts.set(name, existingCount + 1);
        if (!workspaceByOwnerAndName.has(key)) {
            missingWorkspaceNames.set(key, {
                userId: note.userId,
                name,
            });
        }
    }

    const now = new Date();
    const workspaceInserts = [...missingWorkspaceNames.values()];

    if (applyChanges && workspaceInserts.length > 0) {
        await workspaces.bulkWrite(
            workspaceInserts.map(({ userId, name }) => ({
                updateOne: {
                    filter: { userId, name },
                    update: {
                        $setOnInsert: {
                            userId,
                            name,
                            color: "#b4abff",
                            description: "",
                            icon: "folder",
                            coverImage: null,
                            createdAt: now,
                            updatedAt: now,
                        },
                    },
                    upsert: true,
                },
            })),
            { ordered: true }
        );
    }

    const refreshedWorkspaces = (await workspaces.find({}).toArray()).sort(
        (left, right) => {
            const leftDate = left.createdAt?.getTime?.() ?? 0;
            const rightDate = right.createdAt?.getTime?.() ?? 0;
            return leftDate - rightDate || left._id.toString().localeCompare(right._id.toString());
        }
    );
    const refreshedWorkspaceByOwnerAndName = new Map();
    for (const workspace of refreshedWorkspaces) {
        if (
            typeof workspace.userId === "string" &&
            typeof workspace.name === "string"
        ) {
            const key = compoundKey(workspace.userId, workspace.name);
            const current = refreshedWorkspaceByOwnerAndName.get(key);
            if (
                !current ||
                (workspace.createdAt?.getTime?.() ?? 0) <
                    (current.createdAt?.getTime?.() ?? 0)
            ) {
                refreshedWorkspaceByOwnerAndName.set(key, workspace);
            }
        }
    }

    let notesToUpdate = 0;
    const noteOperations = [];

    for (const note of noteDocuments) {
        if (note.workspaceId) {
            continue;
        }

        const name =
            typeof note.workspace === "string" && note.workspace.trim()
                ? note.workspace
                : generalName;
        const workspace =
            name === generalName
                ? null
                : refreshedWorkspaceByOwnerAndName.get(
                      compoundKey(note.userId, name)
                  );

        if (applyChanges && name !== generalName && !workspace) {
            throw new Error(`No workspace could be resolved for note ${note._id}`);
        }

        const filter = { _id: note._id, userId: note.userId };
        if (Object.hasOwn(note, "workspaceId")) {
            filter.workspaceId = note.workspaceId;
        } else {
            filter.workspaceId = { $exists: false };
        }

        noteOperations.push({
            updateOne: {
                filter,
                update: {
                    $set: { workspaceId: workspace?._id ?? null },
                },
            },
        });
        notesToUpdate += 1;
    }

    if (!applyChanges) {
        console.log("Dry run only. Re-run with --apply to write changes.");
    } else {
        for (let offset = 0; offset < noteOperations.length; offset += 500) {
            await notes.bulkWrite(noteOperations.slice(offset, offset + 500), {
                ordered: false,
            });
        }
    }

    console.log(
        JSON.stringify(
            {
                mode: applyChanges ? "apply" : "dry-run",
                workspacesToCreate: workspaceInserts.length,
                notesToUpdate,
                existingReferences,
                generalNotes,
                workspaceMappings: [...mappingCounts].map(([name, count]) => ({
                    name,
                    notes: count,
                })),
                notesScanned: noteDocuments.length,
            },
            null,
            2
        )
    );
} finally {
    await mongoose.disconnect();
}
