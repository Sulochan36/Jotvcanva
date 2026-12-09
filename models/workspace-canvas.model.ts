import mongoose, { Schema, models } from "mongoose";

const WorkspaceCanvasSchema = new Schema(
    {
        workspaceId: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
            unique: true,
        },
        userId: {
            type: String,
            required: true,
            index: true,
        },
        elements: {
            type: [Schema.Types.Mixed],
            default: [],
        },
        appState: {
            type: Schema.Types.Mixed,
            default: {},
        },
        version: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { timestamps: true }
);

export default models.WorkspaceCanvas ||
    mongoose.model("WorkspaceCanvas", WorkspaceCanvasSchema);