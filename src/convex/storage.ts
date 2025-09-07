"use node";

import { action } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getUploadUrl = action({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be authenticated to upload images");
    }
    const url = await ctx.storage.generateUploadUrl();
    return url;
  },
});
