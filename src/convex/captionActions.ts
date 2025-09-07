"use node";

import { HfInference } from "@huggingface/inference";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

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

    const resp = await fetch(fileUrl);
    if (!resp.ok) {
      throw new Error(`Failed to fetch image: ${resp.status}`);
    }
    const blob = await resp.blob();

    // Try multiple models to ensure compatibility with HF Inference availability
    const candidates: Array<string> = [
      "nlpconnect/vit-gpt2-image-captioning",
      "Salesforce/blip-image-captioning-base",
      "Salesforce/blip-image-captioning-large",
      "microsoft/git-large-coco",
    ];

    let caption: string | null = null;
    for (const model of candidates) {
      try {
        const result = await hf.imageToText({
          model,
          data: blob as any,
        });
        const text =
          (Array.isArray(result)
            ? (result[0] as any)?.generated_text
            : (result as any)?.generated_text) ?? null;
        if (text && typeof text === "string" && text.trim().length > 0) {
          caption = text;
          break;
        }
      } catch {
        // try next model
      }
    }

    if (!caption) {
      throw new Error(
        "No available Inference provider for tried models. Please try again later or use a Hugging Face token with Inference API access to image captioning models.",
      );
    }

    await ctx.runMutation(internal.captions.saveCaption, {
      imageFileId: args.fileId,
      caption,
    });

    return caption as string;
  },
});