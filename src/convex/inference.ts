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
      
      const result = await hf.imageToText({
        data: args.image,
        model: "Salesforce/blip-image-captioning-base",
      });

      return result.generated_text;
    } catch (error) {
      console.error("Hugging Face API error:", error);
      throw new Error("Failed to generate caption. Please try again.");
    }
  },
});
