# FlowBlock Chrome

Gentle browser health reminders with AI-aware break opportunities.

FlowBlock tracks active browser screen exposure locally and suggests small health breaks when eyes, breathing, movement, or water clocks become overdue. Reminders are short, gentle nudges with no required countdown. It can show both an in-page toast and a desktop notification. On Claude and ChatGPT, AI generation is used as an extra opportunity signal.

## Development

```bash
npm install
npm run build
```

Load the repo root as an unpacked extension from `chrome://extensions`.

## Production Build

```bash
npm run build:prod
```

Upload the extension root contents, excluding `node_modules`, local logs, and development-only files.

## Privacy

FlowBlock does not send browsing data to any server. It stores settings, local stats, health clocks, and debug events in Chrome storage. Content scripts report only activity state such as reading, typing, media, or idle; they do not collect page text, prompts, AI responses, images, video content, or form contents.
