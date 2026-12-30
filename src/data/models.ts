/** Retail prices and official list prices, USD per 1M tokens. */
export interface Model {
  id: string;
  provider: string;
  input: number;
  output: number;
  officialInput: number;
  officialOutput: number;
}

export const models: Model[] = [
  { id: 'claude-opus-5.6', provider: 'Anthropic', input: 1.2, output: 5.18, officialInput: 4, officialOutput: 20 },
  { id: 'claude-sonnet-5.6', provider: 'Anthropic', input: 0.6, output: 3.0, officialInput: 2, officialOutput: 10 },
  { id: 'gpt-6.3-astra', provider: 'OpenAI', input: 1.22, output: 4.47, officialInput: 8, officialOutput: 40 },
  { id: 'gemini-4-carbon', provider: 'Google', input: 2.48, output: 12.18, officialInput: 4, officialOutput: 20 },
  { id: 'glm-5.4', provider: 'Zhipu AI', input: 0.27, output: 0.99, officialInput: 1.4, officialOutput: 4.4 },
  { id: 'deepseek-v4.1-flash', provider: 'DeepSeek', input: 0.06, output: 0.2, officialInput: 0.15, officialOutput: 0.6 },
  { id: 'kimi-k3.1-pro', provider: 'Moonshot AI', input: 0.83, output: 4.61, officialInput: 2, officialOutput: 10 },
];

export const modelById = (id: string): Model | undefined => models.find((m) => m.id === id);

/** Cost in USD for a single request. */
export const requestCost = (m: Model, inputTokens: number, outputTokens: number): number =>
  (inputTokens * m.input + outputTokens * m.output) / 1_000_000;
