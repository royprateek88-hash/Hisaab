interface SpeechRecognitionResultAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultAlternativeLike | undefined;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<SpeechRecognitionResultLike> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export type SpeechErrorCode = 'unsupported' | 'not-allowed' | 'no-speech' | 'unknown';

export class SpeechInputError extends Error {
  readonly code: SpeechErrorCode;

  constructor(code: SpeechErrorCode, message: string) {
    super(message);
    this.name = 'SpeechInputError';
    this.code = code;
  }
}

export interface ListenOptions {
  onInterim?: (transcript: string) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

function mapErrorCode(rawError: string): SpeechErrorCode {
  if (rawError === 'not-allowed' || rawError === 'service-not-allowed') {
    return 'not-allowed';
  }
  if (rawError === 'no-speech') {
    return 'no-speech';
  }
  return 'unknown';
}

export function listenForExpenseTranscript(
  lang: 'en-IN' | 'hi-IN',
  options?: ListenOptions,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      reject(new SpeechInputError('unsupported', 'Speech recognition not supported'));
      return;
    }

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.interimResults = Boolean(options?.onInterim);
    recognition.maxAlternatives = 1;

    let settled = false;
    let latestTranscript = '';

    const cleanup = () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      options?.signal?.removeEventListener('abort', handleAbort);
    };

    const finishResolve = (value: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const finishReject = (err: SpeechInputError) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const handleAbort = () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
      finishResolve(latestTranscript);
    };

    if (options?.signal) {
      if (options.signal.aborted) {
        finishResolve('');
        return;
      }
      options.signal.addEventListener('abort', handleAbort, { once: true });
    }

    const timeoutMs = options?.timeoutMs ?? 12000;
    const timeoutId = window.setTimeout(() => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors
      }
      finishResolve(latestTranscript);
    }, timeoutMs);

    recognition.onresult = (event) => {
      const chunks: string[] = [];
      let hasFinal = false;

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result?.[0]?.transcript?.trim();
        if (text) {
          chunks.push(text);
        }
        if (result?.isFinal) {
          hasFinal = true;
        }
      }

      latestTranscript = chunks.join(' ').trim();
      if (latestTranscript) {
        options?.onInterim?.(latestTranscript);
      }

      if (hasFinal || !recognition.interimResults) {
        finishResolve(latestTranscript);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'aborted' && latestTranscript) {
        finishResolve(latestTranscript);
        return;
      }
      const code = mapErrorCode(event.error || '');
      finishReject(new SpeechInputError(code, event.error || 'Speech recognition failed'));
    };

    recognition.onend = () => {
      finishResolve(latestTranscript);
    };

    recognition.start();
  });
}
