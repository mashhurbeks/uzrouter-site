import { site } from './site';

export const DEFAULT_MODEL = 'claude-opus-5.6';

export const heroPython = (model = DEFAULT_MODEL) => `from openai import OpenAI

client = OpenAI(
    base_url="${site.apiBaseUrl}",
    api_key="uzr-...",
)

reply = client.chat.completions.create(
    model="${model}",
    messages=[{"role": "user", "content": "Salom!"}],
)
print(reply.choices[0].message.content)`;

export const curlChat = (model = 'claude-sonnet-5.6') => `curl ${site.apiBaseUrl}/chat/completions \\
  -H "Authorization: Bearer $UZROUTER_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${model}",
    "messages": [{"role": "user", "content": "Salom!"}]
  }'`;

export const pythonChat = (model = 'claude-sonnet-5.6') => `import os
from openai import OpenAI

client = OpenAI(
    base_url="${site.apiBaseUrl}",
    api_key=os.environ["UZROUTER_API_KEY"],
)

reply = client.chat.completions.create(
    model="${model}",
    messages=[{"role": "user", "content": "Salom!"}],
)
print(reply.choices[0].message.content)`;

export const jsChat = (model = 'claude-sonnet-5.6') => `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${site.apiBaseUrl}",
  apiKey: process.env.UZROUTER_API_KEY,
});

const reply = await client.chat.completions.create({
  model: "${model}",
  messages: [{ role: "user", content: "Salom!" }],
});
console.log(reply.choices[0].message.content);`;

export const pythonStream = (model = 'deepseek-v4.1-flash') => `stream = client.chat.completions.create(
    model="${model}",
    messages=[{"role": "user", "content": "Toshkent haqida qisqa yozing"}],
    stream=True,
)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")`;

export const jsStream = (model = 'deepseek-v4.1-flash') => `const stream = await client.chat.completions.create({
  model: "${model}",
  messages: [{ role: "user", content: "Toshkent haqida qisqa yozing" }],
  stream: true,
});
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`;

export const envVars = () => `export OPENAI_BASE_URL="${site.apiBaseUrl}"
export OPENAI_API_KEY="uzr-..."`;

export const listModels = () => `curl ${site.apiBaseUrl}/models \\
  -H "Authorization: Bearer $UZROUTER_API_KEY"`;
