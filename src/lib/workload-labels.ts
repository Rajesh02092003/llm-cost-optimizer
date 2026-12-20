export const labels: Record<string, string> = {
  "openai": "OpenAI",
  "anthropic": "Anthropic",
  "google-gemini": "Google Gemini",
  "mistral": "Mistral",
  "deepseek": "DeepSeek",
  "groq": "Groq",
  "chat": "Chat",
  "classification": "Classification / Extraction",
  "summarization": "Summarisation",
  "code-generation": "Code Generation",
  "rag": "RAG / Q&A",
  "agentic": "Agentic / Multi-step",
  "must-stay-frontier": "Must stay frontier",
  "good-enough": "Good enough is fine",
  "cheapest-that-works": "Cheapest that works"
};

export function modelDescription(model: { tier: string; availability?: string }) {
  return [model.tier, model.availability].filter(Boolean).join(" · ");
}
