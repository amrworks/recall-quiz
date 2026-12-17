# Recall Desktop

Windows-first desktop version of Recall. The UI and PDF extraction are local, while Qwen runs natively in Ollama (CPU or supported GPU), not WebGPU. The web version is unchanged.

## Windows

1. Install and start Ollama from https://ollama.com/download.
2. Download Recall-Windows-x64.exe from the desktop build artifact (extract the ZIP first). The executable is unsigned.
3. Open Recall, import a PDF, select a topic and choose Создать AI-тест. The app downloads the selected model automatically if it is missing. No cloud account or API key is needed.

Models: Qwen 2.5 1.5B (~1 GB), 3B (~1.9 GB, default), 7B (~4.7 GB). More memory is needed during inference than for the weights alone.

The first run requires internet for model download. Subsequent quiz generation and PDF extraction can work offline if Ollama and the model are installed. Source notes are sent only to the local loopback Ollama endpoint. Generation is batched four cards at a time; failed cards retry individually. The model stays warm for 30 minutes. Stop generation to study already accepted questions. Performance depends on hardware; no speedup is guaranteed on CPU-only machines.

## Build from source

Install Node.js 22+ and Ollama. From a checkout of this repository:

```sh
cd desktop
npm install
npm run check
npm start
```

For a Windows portable executable, run `npm run dist -- --win portable --x64` on Windows. For macOS, run `npm run dist -- --mac dmg` on a Mac.

The GitHub Actions workflow is manual to avoid unnecessary builds; download the artifact from the completed run. It expires after seven days. The desktop UI is generated from the existing root index.html; prepare.cjs fails if the expected integration points change.

Verification so far: JavaScript parsing and the desktop adapter transformation using the actual committed web UI. Native Ollama, Electron startup, and packaged Windows execution need real-device testing.
