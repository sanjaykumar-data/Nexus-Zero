# Nexus Evidence 2

Open https://nexus-zero-beta.vercel.app/ once online. Wait for Offline ready. Then disconnect and use the same profile and address. After an update reopen the page. Check updates uses the network to check for revised app files. It never uploads training data. Offline chat is shown only if a built-in browser language model is already available. It receives typed chat and up to four previous chat turns, separate from PDF evidence. For Windows Qwen chat see ../python_app.

Extracted text and filenames persist in unencrypted IndexedDB. Anyone using the same browser profile may read them. Clearing site data or browser eviction may remove the library and offline cache. For sensitive work disconnect before selecting documents. No user PDFs, browsing history or chat logs are used to train the packaged classifier.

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
