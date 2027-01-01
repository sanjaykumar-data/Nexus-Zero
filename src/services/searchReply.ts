import type { RetrievalResult } from '../types';

// A null reply delegates to the generative model.
export function searchReply(results: RetrievalResult[], ready: boolean): string | null {
  if (!results.length) {
    return 'No matching passages found. Try a phrase from the document or check that the PDF has finished indexing.';
  }
  if (ready) return null;

  const excerpts = results.slice(0, 3).map(({ chunk }) => {
    const text = chunk.text.trim().replace(/\s+/g, ' ');
    const preview = text.length > 420 ? text.slice(0, 420).trimEnd() + '…' : text;
    return `${chunk.docName} · Page ${chunk.pageNumber}\n${preview}`;
  });
  return ['The local AI model is loading or unavailable. Here are the top search results.', ...excerpts].join('\n\n');
}
