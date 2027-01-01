# Nexus Evidence 1

This browser edition uses a logistic regression classifier trained specifically for selecting direct PDF quotations. It runs without a language model, Ollama or a remote inference service. The separate python_app directory retains the earlier optional Ollama client.

Open https://nexus-zero-beta.vercel.app/ online once and wait for Offline ready. Then disconnect and use the same browser profile and URL. Browser eviction or clearing site data can remove the cache and library. The app fetches static software and updates while online. It keeps extracted text and filenames in unencrypted IndexedDB, and does not submit documents or questions to a server. Anyone with access to the same browser profile may read the library. Use a private device. For sensitive work, disconnect before selecting files. This is not an audited vault.

## Reproduce from web/

Use Node 24 and Python 3.12. Install scikit-learn 1.8.0 for retraining only.

    npm install
    python train.py
    node test.js
    npm run build
    node offline.test.js
    python -m http.server 8000 --bind 127.0.0.1 --directory dist

Training uses 30 authored English and Tamil prompts with one positive and three negative candidates each. No customer data is used. The 10 features encode term overlap, adjacency, number and answer cues. The model ranks candidates, then rules suppress weak results and flag some different numbers across pages. Direct quotations are extracted text, which can differ from visual layout. Check the page. The twelve handcrafted regression cases do not establish real-world accuracy. The offline test simulates a disconnected cache read. It does not cover every browser.

Vocabulary, synonyms and Tamil morphology are limited. Questions requiring reasoning, translation, tables or scanned images may fail. Numerical differences are review hints. This model cannot establish truth or detect all contradictions.
