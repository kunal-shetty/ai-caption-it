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

    // Try multiple models in order to increase success rate across HF Inference tiers
    const candidates: Array<string> = [
      "nlpconnect/vit-gpt2-image-captioning",
      "Salesforce/blip-image-captioning-base",
      "Salesforce/blip-image-captioning-large",
      "microsoft/git-large-coco",
    ];

    let captionRaw: string | null = null;
    let lastErr: unknown = null;
    for (const model of candidates) {
      try {
        const res = await hf.imageToText({
          data: arrayBuffer,
          model,
        });
        const text =
          (Array.isArray(res)
            ? (res[0] as any)?.generated_text
            : (res as any)?.generated_text) ?? null;
        if (text && typeof text === "string" && text.trim().length > 0) {
          captionRaw = text;
          break;
        }
      } catch (err) {
        lastErr = err;
        // continue to next model
      }
    }

    if (!captionRaw) {
      throw new Error(
        "No available Inference provider for tried models. Please try again later or use a Hugging Face token with Inference API access to image captioning models.",
      );
    }

    const playful = captionRaw
      .replace(/^\w/, (c: string) => c.toUpperCase())
      .replace(/\.$/, "");

    return `${playful}.`;
  },
});