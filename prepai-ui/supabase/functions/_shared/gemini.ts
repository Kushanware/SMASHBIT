export type GeminiJsonOptions = {
  temperature?: number;
  maxOutputTokens?: number;
};

const DEFAULT_MODEL = 'gemini-1.5-flash';
const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export function corsHeaders(origin = '*') {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };
}

export function jsonResponse(body: unknown, init: ResponseInit = {}, origin = '*') {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(origin),
      ...(init.headers || {}),
    },
  });
}

export function getGeminiConfig() {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  const model = Deno.env.get('GEMINI_MODEL') || DEFAULT_MODEL;
  const baseUrl = Deno.env.get('GEMINI_BASE_URL') || DEFAULT_BASE_URL;

  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY');
  }

  return { apiKey, model, baseUrl };
}

function extractText(responseJson: any) {
  const candidate = responseJson?.candidates?.[0];
  const parts = candidate?.content?.parts;
  if (Array.isArray(parts)) {
    const textPart = parts.find((part) => typeof part?.text === 'string');
    if (textPart?.text) return String(textPart.text).trim();
  }

  if (typeof responseJson?.text === 'string') {
    return responseJson.text.trim();
  }

  return '';
}

export async function generateGeminiText(prompt: string, options: GeminiJsonOptions = {}) {
  const { apiKey, model, baseUrl } = getGeminiConfig();
  const response = await fetch(`${baseUrl}/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options.temperature ?? 0.4,
        maxOutputTokens: options.maxOutputTokens ?? 1024,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const text = extractText(data);
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }

  return text;
}

export async function generateGeminiJson<T>(prompt: string, options: GeminiJsonOptions = {}): Promise<T> {
  const text = await generateGeminiText(`${prompt}\n\nReturn valid JSON only. No markdown, no code fences.`, {
    temperature: options.temperature ?? 0.2,
    maxOutputTokens: options.maxOutputTokens ?? 1024,
  });

  try {
    return JSON.parse(text) as T;
  } catch {
    const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as T;
  }
}
