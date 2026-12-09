import mongoose, {
    Schema,
    models,
} from "mongoose";

const WorkspaceSchema = new Schema(
    {
        userId: {
            type: String,
            required: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        color: {
            type: String,
            default: "#b4abff",
        },

        description: {
            type: String,
            default: "",
            trim: true,
        },

        icon: {
            type: String,
            default: "folder",
        },

        coverImage: {
            type: String,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

WorkspaceSchema.index({ userId: 1, name: 1 });

export default models.Workspace || mongoose.model("Workspace", WorkspaceSchema);