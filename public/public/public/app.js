
const chat = document.getElementById('chat');
const form = document.getElementById('chat-form');
const input = document.getElementById('message');
const send = document.getElementById('send');
const statusEl = document.getElementById('status');

const history = [];

function addMessage(text, role) {
  const bubble = document.createElement('div');

  bubble.className = `bubble ${role}`;
  bubble.textContent = text;

  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
}

async function checkServer() {
  try {
    const response = await fetch('/api/health');

    statusEl.textContent = response.ok
      ? 'Server connected'
      : 'Server response issue';

  } catch {
    statusEl.textContent = 'Server unavailable';
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const message = input.value.trim();

  if (!message) return;

  addMessage(message, 'user');

  history.push({
    role: 'user',
    content: message
  });

  input.value = '';
  send.disabled = true;
  send.textContent = 'Sending…';

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json'
      },

      body: JSON.stringify({
        message,
        history,
        provider: 'openai'
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || data.message || 'The server could not answer.'
      );
    }

    const reply =
      data.reply ||
      data.response ||
      data.message ||
      data.answer ||
      'The server responded, but no reply text was found.';

    addMessage(reply, 'assistant');

    history.push({
      role: 'assistant',
      content: reply
    });

  } catch (error) {
    addMessage(
      `Sorry, I couldn't reach Viscosity: ${error.message}`,
      'assistant'
    );

  } finally {
    send.disabled = false;
    send.textContent = 'Send';
    input.focus();
  }
});

checkServer();

