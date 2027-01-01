# LensFlow AI Worker

Python + FastAPI service for asynchronous media validation, thumbnails, and upcoming Stage 3 (AI Photo Intelligence) & Stage 4 (AI Album Design Engine) jobs.

## Local Development

```bash
cd ai-worker
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Health check: `GET http://localhost:8000/health`
