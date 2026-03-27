import { useState, useCallback } from 'react';

export interface NvidiaOptions {
  model?: string;
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  enable_thinking?: boolean;
}

export const useNvidia = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateNvidiaResponse = useCallback(async (
    prompt: string, 
    onChunk: (chunk: string) => void,
    apiKey: string = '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',
    options: NvidiaOptions = {}
  ) => {
    setIsLoading(true);
    setError(null);

    const invoke_url = "https://integrate.api.nvidia.com/v1/chat/completions";
    
    // Default to Qwen if no model provided
    const model = options.model || "qwen/qwen3.5-397b-a17b";
    const payload: any = {
      "model": model,
      "messages": [{"role": "user", "content": prompt}],
      "max_tokens": options.max_tokens || 16384,
      "temperature": options.temperature !== undefined ? options.temperature : 0.60,
      "top_p": options.top_p || 0.95,
      "stream": true,
    };

    // Only add thinking for Qwen as per previous request
    if (model.includes('qwen') && options.enable_thinking !== false) {
      payload.chat_template_kwargs = {"enable_thinking": true};
      payload.top_k = 20;
    }

    try {
      const response = await fetch(invoke_url, {
        method: 'POST',
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Accept": "text/event-stream"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `NVIDIA API Error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('Failed to read NVIDIA response stream');

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') break;

            try {
              const json = JSON.parse(dataStr);
              const content = json.choices[0]?.delta?.content || "";
              if (content) onChunk(content);
            } catch (e) {
              console.error('Error parsing NVIDIA SSE chunk', e);
            }
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Error connecting to NVIDIA API');
      console.error('NVIDIA Fetch Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    generateNvidiaResponse
  };
};
