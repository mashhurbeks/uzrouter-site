/**
 * Central product constants. Every page reads these.
 *
 * TODO before publishing: apiBaseUrl is a placeholder on example.com (a reserved
 * domain) on purpose. A guessed real-looking domain could send users' API keys to
 * whoever owns it. Replace it with the production OpenAI-compatible base URL.
 */
export const site = {
  name: 'UzRouter',
  apiBaseUrl: 'https://api.example.com/v1',
  telegramHandle: 'heracula',
  telegramUrl: 'https://t.me/heracula',
  keyPrefix: 'uzr-',
} as const;
