import { v } from "convex/values";
import { internalMutation, mutation, query } from "@/convex/_generated/server";
import { getCurrentUser } from "@/convex/users";
import { Doc } from "@/convex/_generated/dataModel";

// Save a generated caption (internal - called by action after generation)
export const saveCaption = internalMutation({
  args: {
    imageFileId: v.id("_storage"),
    caption: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const userId = user?._id ?? undefined;

    await ctx.db.insert("captions", {
      userId,
      imageFileId: args.imageFileId,
      caption: args.caption,
    });
  },
});

// Public mutation to manually save a caption from the client (optional)
export const saveCaptionManual = mutation({
  args: {
    imageFileId: v.id("_storage"),
    caption: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const userId = user?._id ?? undefined;
    await ctx.db.insert("captions", {
      userId,
      imageFileId: args.imageFileId,
      caption: args.caption,
    });
  },
});

// Get a signed URL for a stored file to preview it
export const getFileUrl = query({
  args: {
    fileId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const url = await ctx.storage.getUrl(args.fileId);
    return url;
  },
});

// List captions for the current user (or anonymous session)
export const listMyCaptions = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    const userId = user?._id ?? undefined;

    if (!userId) {
      return [];
    }

    const results = await ctx.db
      .query("captions")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
    // Resolve URLs in parallel
    const withUrls = await Promise.all(
      results.map(async (doc: Doc<"captions">) => {
        const url = await ctx.storage.getUrl(doc.imageFileId);
        return { ...doc, url };
      })
    );
    return withUrls;
  },
});
