import mongoose, { Schema } from "mongoose";

const NoteSchema = new Schema(

    {
        userId: {
            type: String,
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },

        content: {
            type: String,
            required: true,
        },

        workspace: {
            type: String,
            default: "General",
        },

        workspaceId: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            default: null,
        },

        theme: {
            type: String,
            default: "aurora",
        },

        tags: {
            type: [String],
            default: [],
        },

        isFavorite: {
            type: Boolean,
            default: false,
        },

        isArchived: {
            type: Boolean,
            default: false,
        },

        slug: {
            type: String,
            unique: true,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

NoteSchema.index({ userId: 1, workspaceId: 1 });

const Note = mongoose.models.Note || mongoose.model("Note", NoteSchema);

export default Note;