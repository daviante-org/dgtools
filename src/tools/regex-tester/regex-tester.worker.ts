import { type RegexMatch, matchRegex } from './regex-tester.service';

export interface RegexWorkerRequest {
  id: number
  regex: string
  text: string
  flags: string
}

export interface RegexWorkerResponse {
  id: number
  results: RegexMatch[]
  error?: string
}

globalThis.onmessage = (event: MessageEvent<RegexWorkerRequest>) => {
  const { id, regex, text, flags } = event.data;
  try {
    const results = matchRegex(regex, text, flags);
    globalThis.postMessage({ id, results } satisfies RegexWorkerResponse);
  }
  catch (err) {
    globalThis.postMessage({
      id,
      results: [],
      error: err instanceof Error ? err.message : String(err),
    } satisfies RegexWorkerResponse);
  }
};
