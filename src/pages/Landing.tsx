// TODO: REPLACE THIS LANDING PAGE WITH AN ELEGANT, THEMATIC, AND WELL-DESIGNED LANDING PAGE RELEVANT TO THE PROJECT
import { motion } from "framer-motion";
import { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { ImagePlus, Loader2, RefreshCw, Save, Share2, Sparkles } from "lucide-react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";

export default function Landing() {
  const { isAuthenticated, signIn, signOut, user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const generateUploadUrl = useAction(api.captionsActions.generateUploadUrl);
  const generateCaption = useAction(api.captionsActions.generateCaption);
  const saved = useQuery(api.captions.listMine);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Add: email-otp sign in helper that prompts for an email
  async function handleSignInEmailOtp() {
    const email = window.prompt("Enter your email to receive a one-time code:");
    if (!email) {
      toast("Please enter a valid email");
      return;
    }
    try {
      await signIn("email-otp", { email });
      toast("If that email exists, a one-time code has been sent.");
    } catch (e: any) {
      toast(e?.message ?? "Failed to initiate sign-in");
    }
  }

  const hasImage = useMemo(() => !!file || !!previewUrl, [file, previewUrl]);

  async function onSelectFile(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isAuthenticated) {
      toast("Please sign in to upload images");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setFileId(null);
    setCaption("");
    const localUrl = URL.createObjectURL(f);
    setPreviewUrl(localUrl);
  }

  async function uploadToStorage(chosen: File) {
    const url = await generateUploadUrl({});
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": chosen.type },
      body: chosen,
    });
    if (!res.ok) {
      throw new Error("Upload failed");
    }
    const json = (await res.json()) as { storageId: string };
    return json.storageId;
  }

  async function handleGenerate() {
    if (!isAuthenticated) {
      toast("Please sign in to generate captions");
      return;
    }
    try {
      if (!file && !fileId) {
        toast("Please select an image first");
        return;
      }
      setIsGenerating(true);

      let id = fileId;
      if (!id && file) {
        id = await uploadToStorage(file);
        setFileId(id);
      }
      if (!id) {
        throw new Error("No file selected");
      }

      const result = await generateCaption({ fileId: id as any });
      setCaption(result);
      toast("Caption generated!");
    } catch (e: any) {
      toast(e?.message ?? "Failed to generate caption");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleGenerateAnother() {
    if (!isAuthenticated) {
      toast("Please sign in to generate captions");
      return;
    }
    try {
      setIsGenerating(true);
      const result = await generateCaption({ fileId: fileId as any });
      setCaption(result);
      toast("New caption generated!");
    } catch (e: any) {
      toast(e?.message ?? "Failed to generate another caption");
    } finally {
      setIsGenerating(false);
    }
  }

  /* removed unused handleSave */

  const save = useMutation(api.captions.save);

  async function onSave() {
    if (!isAuthenticated) {
      toast("Please sign in to save to your gallery");
      return;
    }
    try {
      setIsSaving(true);
      await save({ imageFileId: fileId as any, caption });
      toast("Saved to your gallery");
    } catch (e: any) {
      toast(e?.message ?? "Failed to save");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleShare() {
    if (!caption) {
      toast("Generate a caption first");
      return;
    }
    try {
      const combined = caption + (previewUrl ? `\n\n#AIcaption` : "");
      await navigator.clipboard.writeText(combined);
      toast("Caption copied to clipboard");
    } catch {
      toast("Unable to copy to clipboard");
    }
  }

  function clearAll() {
    setFile(null);
    setFileId(null);
    setPreviewUrl(null);
    setCaption("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="min-h-screen flex flex-col"
    >
      {/* Header */}
      <header className="w-full border-b">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="./logo.svg"
              alt="Logo"
              width={36}
              height={36}
              className="rounded-md"
            />
            <h1 className="text-xl font-bold tracking-tight">AI Image Caption Generator</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-sm text-muted-foreground">
              Modern • Minimal
            </div>
            {isAuthenticated ? (
              <>
                <div className="text-sm text-muted-foreground max-w-[12rem] truncate">
                  {user?.name ?? user?.email ?? "Signed in"}
                </div>
                <Button variant="outline" size="sm" onClick={() => signOut()}>
                  Sign out
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={handleSignInEmailOtp}>
                Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-6 py-10 grid gap-8 md:grid-cols-[1.2fr_1fr]">
          {/* Left: Uploader + Preview */}
          <Card className="border">
            <CardHeader>
              <CardTitle className="tracking-tight">Upload</CardTitle>
              <CardDescription>Choose an image, then generate a creative caption.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-3">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onSelectFile}
                />
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                  <ImagePlus className="h-4 w-4 mr-2" />
                  Browse
                </Button>
              </div>

              <div className="rounded-lg border aspect-video flex items-center justify-center overflow-hidden bg-muted">
                {hasImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl ?? undefined}
                    alt="Preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center text-muted-foreground">
                    Drop an image here or click Browse
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3">
              <Button onClick={handleGenerate} disabled={isGenerating || !hasImage}>
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Caption
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={handleGenerateAnother} disabled={isGenerating || !fileId}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Generate Another
              </Button>
              <Button variant="ghost" onClick={clearAll}>
                Clear
              </Button>
            </CardFooter>
          </Card>

          {/* Right: Caption + Actions */}
          <Card className="border">
            <CardHeader>
              <CardTitle className="tracking-tight">Caption</CardTitle>
              <CardDescription>Refine or save your favorite line.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-md border p-4 min-h-24">
                {caption ? (
                  <p className="text-base leading-relaxed">{caption}</p>
                ) : (
                  <p className="text-muted-foreground">Your caption will appear here.</p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3">
              <Button onClick={onSave} disabled={!caption || !fileId || isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save to Gallery
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={handleShare} disabled={!caption}>
                <Share2 className="h-4 w-4 mr-2" />
                Copy Caption
              </Button>
            </CardFooter>
          </Card>
        </div>

        <Separator className="max-w-5xl mx-auto" />

        {/* Gallery */}
        <section className="max-w-5xl mx-auto px-6 py-10 space-y-6">
          <h2 className="text-lg font-semibold tracking-tight">Your Gallery</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {saved?.length ? (
              saved.map((item: any) => (
                <Card key={item._id} className="border">
                  <CardContent className="p-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {item.url ? (
                      <img
                        src={item.url}
                        alt="Saved"
                        className="w-full aspect-video object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-video bg-muted" />
                    )}
                  </CardContent>
                  <CardFooter className="flex items-start justify-start p-4">
                    <p className="text-sm leading-relaxed">{item.caption}</p>
                  </CardFooter>
                </Card>
              ))
            ) : (
              <div className="text-muted-foreground">No saved captions yet.</div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t">
        <div className="max-w-5xl mx-auto px-6 py-6 text-xs text-muted-foreground">
          Built with Convex, Hugging Face, and Shadcn UI.
        </div>
      </footer>
    </motion.div>
  );
}