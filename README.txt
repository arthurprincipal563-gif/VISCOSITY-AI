VISCOSITY AI — ONLINE DEPLOYMENT PACKAGE (BACKEND + PATCHED APP SCRIPT)

WHAT HAS BEEN PREPARED
- Backend listens on 0.0.0.0 and uses the host-provided PORT.
- API routes: /api/health, /api/chat and /api/compare.
- API keys are read from server environment variables, not browser storage.
- The supplied app 2.js has been copied to public/app.js and its API URLs changed from localhost:3001 to relative /api paths.
- Model selection is passed through to the provider APIs.

IMPORTANT: THIS IS NOT YET A COMPLETE WEBSITE
The upload supplied to us contained only app 2.js, not index.html, CSS, images, or other frontend assets. Those files are required to render the actual Viscosity interface. Put the original frontend files into public/. Ensure the HTML loads app.js (or rename the script reference accordingly).

KNOWN FEATURE LIMITATIONS
- /api/agent returns HTTP 501 because the coding-agent backend was not supplied or implemented.
- Web search/deep research are not implemented by this starter; the supplied app sends those flags, but this backend does not yet use them.
- Chat responses currently return an empty citations list.
- Conversations, tasks and notes in the supplied script are stored in browser localStorage, not a shared cloud database.

DEPLOYMENT (after adding the missing frontend)
1. Upload this project to a Git repository.
2. Create a Node web service on Render (or another Node host) connected to that repository.
3. Build command: npm install
4. Start command: npm start
5. Add OPENAI_API_KEY in the host's private Environment settings. Optionally add GEMINI_API_KEY and ANTHROPIC_API_KEY.
6. Deploy, open the public service URL, and test a chat.

Never upload a real .env file or expose API keys in public JavaScript or a public repository.
