# LLMhub

## Audio transcription

The **Transcribe Audio** page accepts one WAV or MP3 file up to 10 MB. To use
OpenRouter, set `STT_MODEL=openai/whisper-large-v3-turbo` in `backend/.env` and
keep your existing `LLM_API_KEY`. OpenRouter bills this model by audio duration.

For a self-hosted, OpenAI-compatible speech server, set `STT_BASE_URL` to its API
base URL (typically ending in `/v1`) and `STT_MODEL` to the server's model ID.
Set `STT_API_KEY` if that server requires authentication.

Start the backend with `node --env-file=.env --run dev` from `backend/` and the
frontend with `npm run dev` from `frontend/`. You can also call the API directly:

```bash
curl -i http://localhost:3000/transcriptions -F 'audio=@recording.wav'
```
docker compose up --build -d
docker compose ps
docker compose logs -f frontend backend ollama