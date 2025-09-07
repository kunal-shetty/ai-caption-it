"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";

// Generate a URL for the browser to upload a file directly to Convex storage
export const generateUploadUrl = action({
  args: {},
  handler: async (ctx) => {
    const url = await ctx.storage.generateUploadUrl();
    return url;
  },
});

// Generate an image caption using Hugging Face BLIP model
export const generateCaption = action({
  args: {
    fileId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const blob = await ctx.storage.get(args.fileId);
    if (!blob) {
      throw new Error("File not found");
    }

    const arrayBuffer = await blob.arrayBuffer();

    const { HfInference } = await import("@huggingface/inference");

    const token = process.env.HF_ACCESS_TOKEN;
    if (!token) {
      throw new Error(
        "Hugging Face token missing. Please set HF_ACCESS_TOKEN in Integrations.",
      );
    }

    const hf = new HfInference(token);
    // Use a widely available image captioning model
    const model = "nlpconnect/vit-gpt2-image-captioning";
    const result = await hf.imageToText({
      data: arrayBuffer,
      model,
    });

    const captionRaw =
      (Array.isArray(result)
        ? (result[0] as any)?.generated_text
        : (result as any)?.generated_text) ?? "A photo";

    const playful = captionRaw
      .replace(/^\w/, (c: string) => c.toUpperCase())
      .replace(/\.$/, "");

    return `${playful}.`;
  },
});