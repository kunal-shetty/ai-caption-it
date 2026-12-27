# AI Caption It

Upload an image and get a creative caption for it. Save the ones you like to a gallery.

## Features

- Drag-and-drop image upload
- AI captions through Hugging Face
- Copy, regenerate and save captions
- Email code or guest sign-in

## Built with

React 19, Vite, TypeScript, Tailwind CSS, Convex, Hugging Face

## Getting started

```bash
git clone https://github.com/kunal-shetty/ai-caption-itt.git
cd ai-caption-itt
pnpm install
pnpm dev
```

Start the Convex backend in a second terminal:

```bash
npx convex dev
```

The front end needs `VITE_CONVEX_URL`. Set `HF_ACCESS_TOKEN` (your Hugging Face token) in the Convex environment.

## Project structure

| Path | Contents |
| --- | --- |
| `src/pages` | Landing and sign-in pages |
| `src/convex` | Backend: captions, auth and schema |
| `src/components` | UI components |
