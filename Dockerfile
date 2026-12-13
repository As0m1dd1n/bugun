# Открытое демо одним контейнером: собранный фронтенд и API на одном порту
FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY frontend ./
RUN npm run build

FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/app backend/app
COPY backend/seed_media backend/seed_media
COPY --from=web /web/dist frontend/dist
ENV PUBLIC_DEMO=true DEV_MODE=true
# демо-данные готовятся при сборке, чтобы сервер просыпался быстро
RUN cd backend && python -c "from app.seed import seed_if_empty; seed_if_empty()"
CMD ["sh", "-c", "uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-8000}"]
