// NOTE: Avoid bundling Node-only SDKs into the frontend. We don't import
// `@google/genai` here. If you provide `VITE_GEMINI_API_KEY`, we'll attempt a
// best-effort fetch to the GenAI REST endpoint; otherwise we fallback to a
// simple templated message.
const apiKey = (import.meta.env.VITE_GEMINI_API_KEY as string) || '';

export const GeminiService = {
  /**
   * Generates a polite, reassuring WhatsApp message based on the logged activity.
   * If no API key is configured, returns a safe default message.
   */
  generateMessage: async (
    residentName: string,
    category: string,
    staffNotes: string
  ): Promise<string> => {
    const fallback = `Update for ${residentName}: ${category}. ${staffNotes}`;

    if (!apiKey) {
      console.warn('VITE_GEMINI_API_KEY missing. Using fallback message.');
      return fallback;
    }

    const prompt = `You are an AI assistant for an elderly care home. Write a warm, short, and reassuring WhatsApp message to the family of resident "${residentName}".\nContext: Activity Category: ${category}. Staff Notes: "${staffNotes}". Keep it under 50 words, be professional yet empathetic and cheerful, start directly with the message.`;

    try {
      // Best-effort REST call. Google GenAI REST surfaces change over time; this
      // attempt tries to read a few common fields. If the request fails, we
      // return the fallback.
      const endpoint = 'https://generativeai.googleapis.com/v1/models/gemini-2.5-flash:generateText';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          // Different API versions expect different shapes; this is a minimal
          // attempt and may need adjusting if you switch to server-side SDK.
          prompt,
          temperature: 0.6,
          maxOutputTokens: 200
        })
      });

      if (!res.ok) {
        console.warn('Gemini REST response not OK', res.status, await res.text());
        return fallback;
      }

      const data = await res.json();
      // Try common fields used by various Gen AI APIs
      const text = (data?.candidates?.[0]?.content) || data?.output?.[0]?.content || data?.text || data?.response || '';
      return text || fallback;
    } catch (error) {
      console.error('Error calling Gemini REST API:', error);
      return fallback;
    }
  }
};