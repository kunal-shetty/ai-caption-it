"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { HfInference } from "@huggingface/inference";

export const caption = action({
  args: { image: v.bytes() },
  handler: async (ctx, args) => {
    const token = process.env.HF_ACCESS_TOKEN;
    if (!token) {
      throw new Error("HF_ACCESS_TOKEN environment variable is required. Please set it in your Integrations settings.");
    }

    try {
      const hf = new HfInference(token);

      const candidates: Array<string> = [
        "nlpconnect/vit-gpt2-image-captioning",
        "Salesforce/blip-image-captioning-base",
        "Salesforce/blip-image-captioning-large",
        "microsoft/git-large-coco",
      ];

      let out: string | null = null;
      for (const model of candidates) {
        try {
          const result = await hf.imageToText({
            data: args.image,
            model,
          });
          const text =
            (Array.isArray(result)
              ? (result[0] as any)?.generated_text
              : (result as any)?.generated_text) ?? null;
          if (text && typeof text === "string" && text.trim().length > 0) {
            out = text;
            break;
          }
        } catch {
          // continue
        }
      }

      if (!out) {
        throw new Error(
          "No available Inference provider for tried models. Please try again later or use a Hugging Face token with Inference API access to image captioning models.",
        );
      }

      return out;
    } catch (error) {
      console.error("Hugging Face API error:", error);
      throw new Error("Failed to generate caption. Please try again.");
    }
  },
});