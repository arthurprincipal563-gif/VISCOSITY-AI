import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const keys = {
  openai: process.env.OPENAI_API_KEY,
  gemini: process.env.GEMINI_API_KEY,
  claude: process.env.ANTHROPIC_API_KEY,
};
const defaults = {
  openai: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  gemini: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  claude: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5',
};
const systemPrompt = 'You are Viscosity, a helpful personal AI assistant.';

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, providers: Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, Boolean(key)])) });
});

function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-12).filter(m => ['user', 'assistant'].includes(m?.role) && typeof m?.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 12000) }));
}

async function askOpenAI(message, history, model) {
  if (!keys.openai) throw new Error('OpenAI is not configured. Add OPENAI_API_KEY in your hosting environment.');
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${keys.openai}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: model || defaults.openai, messages: [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: message }] }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || `OpenAI request failed (${response.status}).`);
  return data.choices?.[0]?.message?.content || 'No answer was returned.';
}
async function askGemini(message, history, model) {
  if (!keys.gemini) throw new Error('Gemini is not configured. Add GEMINI_API_KEY in your hosting environment.');
  const contents = [...history, { role: 'user', content: message }].map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  const selectedModel = model || defaults.gemini;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(keys.gemini)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents, systemInstruction: { parts: [{ text: systemPrompt }] } }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || `Gemini request failed (${response.status}).`);
  return data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || 'No answer was returned.';
}
async function askClaude(message, history, model) {
  if (!keys.claude) throw new Error('Claude is not configured. Add ANTHROPIC_API_KEY in your hosting environment.');
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': keys.claude, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: model || defaults.claude, max_tokens: 1200, system: systemPrompt, messages: [...history, { role: 'user', content: message }] }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || `Claude request failed (${response.status}).`);
  return data.content?.filter(c => c.type === 'text').map(c => c.text).join('') || 'No answer was returned.';
}
const providerFns = { openai: askOpenAI, gemini: askGemini, claude: askClaude };

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [], provider = 'openai', model } = req.body || {};
    if (typeof message !== 'string' || !message.trim()) return res.status(400).json({ error: 'Message cannot be empty.' });
    if (!providerFns[provider]) return res.status(400).json({ error: 'Unsupported AI provider.' });
    const answer = await providerFns[provider](message.trim().slice(0, 20000), cleanHistory(history), model);
    res.json({ answer, citations: [] });
  } catch (e) { res.status(502).json({ error: e.message || 'AI request failed.' }); }
});

app.post('/api/compare', async (req, res) => {
  try {
    const { message, history = [], providers = [], model } = req.body || {};
    if (typeof message !== 'string' || !message.trim()) return res.status(400).json({ error: 'Message cannot be empty.' });
    const selected = [...new Set(providers)].filter(p => providerFns[p] && keys[p]);
    if (selected.length < 2) return res.status(400).json({ error: 'Configure at least two AI provider API keys to compare answers.' });
    const safeHistory = cleanHistory(history);
    const responses = await Promise.all(selected.map(async provider => {
      try { return { provider, answer: await providerFns[provider](message.trim().slice(0, 20000), safeHistory, provider === req.body.provider ? model : undefined), citations: [] }; }
      catch (e) { return { provider, error: e.message }; }
    }));
    res.json({ responses, synthesis: responses.filter(r => r.answer).map(r => `${r.provider.toUpperCase()}\n${r.answer}`).join('\n\n') });
  } catch (e) { res.status(500).json({ error: e.message || 'Comparison failed.' }); }
});

app.post('/api/agent', (_req, res) => res.status(501).json({ error: 'The coding-agent feature is not implemented in this deployment package yet.' }));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'), err => {
    if (err) res.status(404).send('Viscosity frontend is incomplete: add your original index.html and CSS files to the public folder.');
  });
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, '0.0.0.0', () => console.log(`Viscosity server listening on ${port}`));
