import mongoose, { Schema, models } from "mongoose";

const WorkspaceDocumentSchema = new Schema(
    {
        workspaceId: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
        },
        userId: {
            type: String,
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: ["readme"],
            default: "readme",
            required: true,
        },
        content: {
            type: String,
            default: "",
        },
        isGenerated: {
            type: Boolean,
            default: false,
        },
        generatedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

WorkspaceDocumentSchema.index(
    { workspaceId: 1, type: 1 },
    { unique: true }
);

export default models.WorkspaceDocument ||
    mongoose.model("WorkspaceDocument", WorkspaceDocumentSchema);
