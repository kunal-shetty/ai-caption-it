"use node";

import { HfInference } from "@huggingface/inference";
import { v } from "convex/values";
import { internal } from "@/convex/_generated/api";
import { internalAction } from "@/convex/_generated/server";

// Generate a temporary upload URL to upload the image from the client
export const generateUploadUrl = internalAction({
  args: {},
  handler: async (ctx) => {
    // Note: storage.generateUploadUrl is only available in actions
    const url = await ctx.storage.generateUploadUrl();
    return url;
  },
});

// Generate a caption for a given storage file
export const generateCaption = internalAction({
  args: {
    fileId: v.id("_storage"),
    // Optional style hint; currently unused but available for future variation tuning
    style: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const fileUrl = await ctx.storage.getUrl(args.fileId);
    if (!fileUrl) {
      throw new Error("File not found or URL could not be generated.");
    }

    const token = process.env.HF_ACCESS_TOKEN;
    if (!token) {
      throw new Error("Missing Hugging Face token. Please set HF_ACCESS_TOKEN in Integrations.");
    }

    const hf = new HfInference(token);

    // Using BLIP image captioning model
    const model = "Salesforce/blip-image-captioning-base";

    // imageToText accepts URL or Blob/ArrayBuffer; we pass the signed URL
    // Fetch the image bytes from the signed URL and pass a Blob to HF
    const resp = await fetch(fileUrl);
    if (!resp.ok) {
      throw new Error(`Failed to fetch image: ${resp.status}`);
    }
    const blob = await resp.blob();

    const result = await hf.imageToText({
      model,
      data: blob as any,
    });

    const caption = (Array.isArray(result) ? result[0]?.generated_text : (result as any)?.generated_text) ?? "A photo";
    // Save the generated caption via internal mutation
    await ctx.runMutation(internal.captions.saveCaption, {
      imageFileId: args.fileId,
      caption,
    });

    return caption as string;
  },
});
