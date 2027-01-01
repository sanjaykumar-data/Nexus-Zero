# Nexus Zero for Python

Use Python 3.12 with SQLite FTS5. On Windows, extract the ZIP, double-click start.bat and open http://127.0.0.1:8765 after startup. First setup requires internet. Stop with Ctrl+C.

Manual setup from this folder in an activated virtual environment

    python -m pip install -r requirements.txt
    python -m unittest
    python app.py

## Using the workspace

Drop one or more trusted text PDFs. Search a specific topic or number. Pick a file to limit results or select All documents. Open a passage to see extracted page text. The arrow in the header clears the conversation. Remove a file with ×. Scans require OCR elsewhere. Page numbers start at 1 and follow file order.

The local FastAPI process uses SQLite FTS5 with BM25 ranking and prefix terms. It stores extracted text and filenames unencrypted in ~/.nexus-zero/library.sqlite. Originals stay in their existing locations. Deleting a document removes it from search, without secure erasure. Conversation history lasts until reload. Keep this single-user server on loopback. Use only trusted files as complex PDFs can exhaust memory.

## Optional generated answers

Windows shortcut: open Ollama and run start-ai.bat to download Qwen3 1.7B if missing and enable AI. If port 8765 is busy, use the URL printed by the launcher. The web and desktop libraries are separate.

With Ollama installed and running locally, download a small local model once. In Windows Command Prompt run

    ollama pull qwen3:1.7b
    set NEXUS_MODEL=qwen3:1.7b
    start.bat

On macOS or Linux run the pull command and then NEXUS_MODEL=qwen3:1.7b python app.py. Enable Local AI beside the search scope. The question and up to three passages go to the local Ollama API. Use a local model only. Check generated citations against the source text. Without a model the app returns ranked excerpts. This edition does not implement vector search, original PDF rendering or WebGPU.

## Offline chat

After the first installation and local model download, launch start-ai.bat and select Offline chat. General conversation uses the local Ollama chat endpoint and keeps up to four recent turns in page memory. PDFs remain separate. Use PDF search for document questions. The web edition under web/ uses its own trained ranking model. The desktop app uses SQLite search and optional Qwen. The Python tests use a simulated local model response. To disable Ollama cloud features set OLLAMA_NO_CLOUD=1 for the Ollama process and restart Ollama.

The Windows launcher checks installed models first in the order qwen3:1.7b, qwen2.5:1.5b, qwen3:0.6b. It prompts before pulling a missing model. For chat without Ollama, open the web edition and choose Offline chat, Nexus Lite or Local GGUF. These are distinct from the Python edition.

Version 4.3 includes local clock and lookup tools shared with the web edition. Keep everyday.js and catalog.js beside app.py. Use the full updated folder. Data sources and attribution are in ../web/README.md.
