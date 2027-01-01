# Nexus Zero 6.2

Open [Nexus Zero](https://nexus-zero-beta.vercel.app/) online in each browser profile. Click the offline indicator and verify that every file is available. Reopen the same URL in the same profile after disconnecting. Use Check updates while online to install changes. Clearing site data deletes local conversations, files and the offline copy.

## Choose an engine

Nexus Lite handles built-in skills, 41 study topics and local calculations. It uses small trained models for instruction selection, evidence ranking and completion. It does not generate arbitrary answers. Browser AI appears only when the browser reports a local model as available. Local GGUF requires a compatible trusted single chat model under 1.8 GB. You select it again after reloading. The app makes no model downloads.

The sliders button beside the engine selector opens Model settings. Auto uses the browser's reported logical cores and approximate memory when available. Hardware brands play no role. One or two reported cores or up to 2 GB of reported memory select Light. At least eight cores and 8 GB select Extended. Other cases use Balanced. Missing CPU information defaults to one thread. A user override applies to the next GGUF load in this tab. The search worker uses the automatic profile independently.

| Profile | Context requested | Output limit | CPU thread ceiling | Cached library files |
|---|---:|---:|---:|---:|
| Light | 1,536 | 192 | 2 | 6 |
| Balanced | 3,072 | 384 | 4 | 16 |
| Extended | 6,144 | 768 | 8 | 32 |

The runtime reserves a logical core when possible. Without cross-origin isolation or shared memory it requests one thread. Serve over HTTPS with the headers in vercel.json for these capabilities. Plain local HTTP on localhost can still exercise the single-thread path. GPU requests are optional and experimental. On a reported loading failure, the app tries CPU mode and, if needed, Light with one thread. A browser process killed by memory pressure cannot retry. GGUF prompt history keeps up to 12 complete recent exchanges within an estimated token budget. Model-specific chat templates may use more space.

## Data and testing

Regular chat histories stay unencrypted in IndexedDB. Temporary chat skips history. Opening Vault keeps new saved conversations and imports in separate encrypted stores. Import PDFs, UTF-8 TXT or Markdown into Library for local retrieval. These imports do not train model weights.

Run npm install and npm run build in web/. The speed test uses fixed bilingual inputs and reports a warm median for the two Lite model components. Runtime interface checks and simulated fallback tests do not constitute measurements on physical hardware or on real GGUF weights.

## Historical notes and reproducibility


Open https://nexus-zero-beta.vercel.app/ once online. Wait for Offline ready. Then disconnect and use the same profile and address. After an update reopen the page. Check updates uses the network to check for revised app files. It never uploads training data. Offline chat is shown only if a built-in browser language model is already available. It receives typed chat and up to four previous chat turns, separate from PDF evidence. For Windows Qwen chat see ../python_app.

In versions 1 and 2, extracted text and filenames persisted in unencrypted IndexedDB. See version 3 below for the current storage policy. Anyone using the same browser profile may read them. Clearing site data or browser eviction may remove the library and offline cache. For sensitive work disconnect before selecting documents. No user PDFs, browsing history or chat logs are used to train the packaged classifier.

## Rebuild and update

Use Node 24 and Python 3.12 with scikit-learn 1.8.0. The published build uses the included weights.

    npm install
    npm run build
    node test.js
    node offline.test.js
    python -m http.server 8000 --bind 127.0.0.1 --directory dist

Get [SQuAD 1.1 dev](https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v1.1.json) and run these from web/. Supply a different properly licensed SQuAD-format corpus in place of dev-v1.1.json to retrain. Review metrics on new data before shipping weights.

    python retrain.py dev-v1.1.json
    node evaluate.mjs dev-v1.1.json
    node test.js
    npm run build
    node offline.test.js

The neural model ranks sentences using 26 lexical, phrase, numeric and answer-type features and two hidden layers (16 and 8 units). The earlier 10-feature logistic model supplies a fallback for Tamil and contributes to quote selection. train.py regenerates that earlier model. The model does not memorize the dataset as a searchable knowledge base. It needs extracted text from a PDF. It can miss paraphrases, misread tables and return false matches.

## Data attribution and limitations

SQuAD 1.1 by Rajpurkar, Zhang, Lopyrev and Liang, Stanford, based on Wikipedia. [Source and license](https://rajpurkar.github.io/SQuAD-explorer/). The derived neural weights are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Text was segmented and converted to feature vectors and labels indicating answer-string occurrence. Corpus not redistributed.

Custom development split of the English dev set. Articles with zero-based index divisible by five were reserved for development. 8,046 training questions produced 41,587 candidate pairs. Of 2,524 remaining questions, the highest-scoring sentence contained a reference string 2,042 times versus 1,997 for the baseline. With abstention, 1,682 direct quotes were returned and 1,461 contained a reference string. Model and thresholds were selected using this split. These are internal diagnostics on supplied paragraphs, not independent benchmark scores or full PDF accuracy. Substring checks can count incidental matches. No broad Tamil or generative quality benchmark has been run.

## Version 3 — offline controls and bilingual reranking

The deployed web/ app now starts in temporary storage. Plaintext IndexedDB documents from earlier versions remain accessible outside the vault. Open Vault before adding sensitive PDFs. Opening it clears temporary documents and the current conversation in this tab. To move older files, keep originals, add them to the vault, verify by locking and reopening, then remove earlier copies separately. No automatic migration or secure deletion. A passphrase of 12 or more characters is required. Use a long unique passphrase. Losing it or clearing browser storage loses access. Lock each open tab before leaving the device.

Vault encrypts extracted text and filenames using browser Web Crypto AES-256-GCM with fresh 96-bit IVs, record ID binding and PBKDF2-SHA256 with 600,000 iterations and a random 16-byte salt. File digests, count and approximate sizes remain visible. It does not protect original files, the separate Python SQLite database, unlocked sessions, malicious extensions, compromised updates or the operating system. Lock reloads the page. Idle timer targets five minutes and can be delayed by suspended tabs. No independent audit.

Choose EN or Tamil and press Mic to dictate on devices with a matching installed local speech engine. Review and send manually. Read aloud uses installed local voices only. No remote fallback. Local word completion learns a variable-order word model from the first 250,000 characters in the selected document scope at request time. Enter a seed phrase, then choose Complete text from PDFs. Counts stay in memory. Generated continuations are not verified quotations. Browser and Python chat still use separate optional models.

### Pairwise training

Use the above SQuAD file and only the two ancient Tamil text lines from [Thiruvalluvar's 1,330 couplets](https://github.com/tk120404/thirukkural/blob/master/thirukkural.json). Exclude commentary and translations. With thirukkural.json saved locally run the following from web/ in a POSIX shell.

    node -e "console.log(JSON.stringify(require('./thirukkural.json').kural.map(k=>k.Line1+' '+k.Line2)))" > tamil.json
    node pairs.mjs dev-v1.1.json tamil.json pairs.bin
    node tamil.mjs tamil-extra.bin
    cat pairs.bin tamil-extra.bin > combined.bin
    python fit_rank.py combined.bin
    node evaluate.mjs dev-v1.1.json
    node test.js
    node version3.test.js
    node crypto.test.js
    npm run build
    node offline.test.js

Do not commit raw corpora, temporary binaries or private documents. The new derived rank weights are distributed under CC BY-SA 4.0 with the SQuAD attribution above. Training uses 8,045 English questions, 2,128 synthetic verse queries and 1,040 Tamil field queries, each compared with 96 alternatives. Another 120,000 template-generated Tamil queries produce 360,000 comparisons. In total 1,436,448 pairwise training records. These are correlated examples and include easy negatives. They are not unique human-labelled questions. The new pairwise logistic model reranks across pages and contributes to Tamil sentence ranking. English sentence selection within a page retains the v2 classifier. The earlier English diagnostics remain unchanged. Twenty synthetic Tamil checks cover field selection in two-page fixtures, not general Tamil comprehension.

## Version 4 — offline assistant

Select Offline chat without adding a PDF. Modes keep separate context. Switching mode or engine clears chat. Enter submits, Shift+Enter inserts a line break. PDF mode has Key passages and Compare, which extracts one result per document for the entered topic. Check each citation before using a result. The PDF ranking weights are unchanged from v3.

* Nexus Lite is a small local study assistant with a term-weighted nearest-example classifier, ten authored bilingual topics, arithmetic and extractive summaries. Try "What is machine learning?", "தமிழில்", "example", "8 % of 250", or "Summarize: " followed by a passage. It is limited to the supplied patterns and utilities. It cannot answer arbitrary questions.
* Local GGUF uses the bundled @wllama/wllama 4.1.0 runtime with a user-selected single GGUF chat model below 1.8 GB. Select only a trusted file with a chat template. Loading uses CPU and a 3072-token context. The browser can run out of memory even for files below the limit. Reselect the file after reload. The app does not fetch a GGUF model or send chat to a remote inference endpoint. The initial static download includes about 10 MB of WebAssembly. Model weights and model licensing are separate. The runtime export and WebAssembly compilation are checked during build. No real GGUF inference benchmark was run.
* Browser AI appears only when the built-in language model reports that it is already available. Browser AI and GGUF receive up to four earlier turns, without PDF contents. Stop cancels generation where the engine supports cancellation.

From web/, npm install then npm run build runs model, storage, chat, simulated cache, DOM and simulated IndexedDB checks before deployment. For GitHub deployment use web as the project root. Tests with simulated browser APIs do not establish performance on a specific device.

## Version 4.1 — search performance

A module worker builds an inverted index after multi-page import. The first query after restoration may have to build the index. For low-memory devices the worker reuses at most 16 documents or 2.4 million text characters. Documents over 1.5 million characters use a scan. Removing a file or unlocking a vault clears the search worker. Vault decryption and worker messages add time outside ranking. The displayed search timing includes retrieval and scoring up to the start of rendering. No timing is transmitted.

Reproduce the Node search benchmark with node benchmark.mjs dev-v1.1.json. Treat the first 400 held-out paragraphs as pages, run 20 distinct questions and compare stdout across revisions. Timing goes to stderr, with the first request separated from the median of the remaining 19. For the earlier baseline copy benchmark.mjs into web/ at commit 9215af566fb9ba9baf6494e2044ebbe34a1c7626. This isolates the ranking code. It excludes rendering, network, browser storage and model generation.

Nexus Lite also handles mean, median, sum and follow-up arithmetic. Try “சராசரி 10 20 30” then “ans * 2”.

## 4.3 — everyday offline answers

The device clock handles Tamil, Tanglish and English calendar and time questions locally, including yesterday, tomorrow and day offsets. The date depends on device time and timezone, with explicit India requests using Asia/Kolkata. Clock questions bypass the model and PDF retrieval. For a literal PDF search put the phrase in double quotes. No internet clock or location API is called.

The offline table includes 249 country/territory records and 118 elements. Coverage varies by field. Capitals and currencies can change and multi-capital entries may be incomplete. Static tables are for reference. Country labels can use the browser's built-in Tamil region names. In web chat ask "Capital of Japan" followed by "its currency?". Other examples include "இன்னைக்கு டேட் என்ன?", "in 10 days", "atomic number of oxygen" and "5 km to m".

Sources for the static data

* [DataHub country codes](https://github.com/datasets/country-codes) — see the source metadata and upstream credits. [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/). Only codes, names, capital, region and currency fields retained. Minor display edits for LK, ZA and US.
* [Bowserinator periodic table](https://github.com/Bowserinator/Periodic-Table-JSON) — derived numeric and identifier data only. No descriptions, images or biographies. The element order supplies the atomic number.

Run python catalog.py country-codes.csv PeriodicTableJSON.json with the upstream files to regenerate. Keep copies of catalog.js and everyday.js synchronized with python_app. Run node everyday.test.js for rollover, timezones, exclusions, units and data tests. These additions are deterministic tools and data, not additional language model training.
