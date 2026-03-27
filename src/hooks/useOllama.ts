import { useState, useEffect, useCallback } from 'react';

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details: {
    format: string;
    family: string;
    families: string[] | null;
    parameter_size: string;
    quantization_level: string;
  };
}

export const useOllama = () => {
  const [isOnline, setIsOnline] = useState(false);
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [currentModel, setCurrentModel] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      if (response.ok) {
        const data = await response.json();
        setIsOnline(true);
        setModels(data.models || []);
        if (!currentModel && data.models?.length > 0) {
          setCurrentModel(data.models[0].name);
        }
        setError(null);
      } else {
        setIsOnline(false);
      }
    } catch (err) {
      setIsOnline(false);
      // Don't set error here to avoid noisiness if Ollama is just not running
    }
  }, [currentModel]);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, [checkStatus]);

  const generateResponse = async (prompt: string, onChunk: (chunk: string) => void) => {
    if (!isOnline || !currentModel) {
      setError('Ollama is offline or no model selected');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: currentModel,
          prompt: prompt,
          stream: true
        })
      });

      if (!response.ok) throw new Error('Failed to generate response');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('Failed to read response stream');

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const json = JSON.parse(line);
            if (json.response) onChunk(json.response);
            if (json.done) break;
          } catch (e) {
            console.error('Error parsing Ollama chunk', e);
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Error connecting to Ollama');
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isOnline,
    models,
    currentModel,
    setCurrentModel,
    isLoading,
    error,
    generateResponse,
    checkStatus
  };
};
