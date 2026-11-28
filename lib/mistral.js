// Mistral API client. All calls happen server-side — the key never reaches
// a browser. When no key is configured, Relais runs in simulated mode and
// every function here is bypassed in favour of the deterministic agents.

const API = 'https://api.mistral.ai/v1';

export const DEFAULT_MODELS = {
  // Working defaults for the demo; production model IDs are an open
  // question with the Mistral team (see the handover document).
  medium: 'mistral-medium-latest', // missions, negotiation, merging, structured output
  transcribe: 'voxtral-mini-latest', // voice notes to text
  ocr: 'mistral-ocr-latest', // CVs and LinkedIn "Save to PDF" exports
  embeddings: 'mistral-embed', // matching across the whole network
};

export function createMistralClient({ apiKey, models = {}, fetchImpl = fetch } = {}) {
  const model = { ...DEFAULT_MODELS, ...models };
  const key = apiKey ?? process.env.MISTRAL_API_KEY ?? null;

  async function call(path, body, { headers = {} } = {}) {
    const res = await fetchImpl(`${API}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Mistral API ${path} failed (${res.status}): ${text.slice(0, 300)}`);
    }
    return res.json();
  }

  return {
    isLive: () => Boolean(key),

    model,

    /**
     * Chat completion with optional structured output (JSON schema),
     * the call behind every agent in live mode.
     */
    async chat(messages, { responseFormat = null, temperature = 0.4, modelId } = {}) {
      const body = {
        model: modelId ?? model.medium,
        messages,
        temperature,
      };
      if (responseFormat) body.response_format = responseFormat;
      const data = await call('/chat/completions', body);
      const content = data.choices?.[0]?.message?.content ?? '';
      if (responseFormat?.type === 'json_schema') return JSON.parse(content);
      return content;
    },

    /**
     * Voxtral: voice notes to text. audio is base64, mimeType per
     * WhatsApp (ogg/opus) or web recording.
     */
    async transcribe({ audioBase64, filename = 'note.ogg', mimeType = 'audio/ogg', language = null }) {
      const boundary = `relais-${Date.now()}`;
      const fields = [
        `--${boundary}\r\nContent-Disposition: form-data; name="model"\r\n\r\n${model.transcribe}\r\n`,
        language ? `--${boundary}\r\nContent-Disposition: form-data; name="language"\r\n\r\n${language}\r\n` : '',
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`,
      ].join('');
      const res = await fetchImpl(`${API}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body: fields + audioBase64 + `\r\n--${boundary}--\r\n`,
      });
      if (!res.ok) throw new Error(`Voxtral transcription failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      return data.text ?? '';
    },

    /**
     * Mistral OCR: CVs and LinkedIn PDF exports.
     */
    async ocr({ documentUrl, pages = null }) {
      const data = await call('/ocr', {
        model: model.ocr,
        document: { type: 'document_url', document_url: documentUrl, ...(pages ? { pages: [pages] } : {}) },
      });
      return (data.pages ?? []).map((p) => p.markdown).join('\n\n');
    },
  };
}
