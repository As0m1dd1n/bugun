# Сервис backend на Vercel (см. vercel.json): FastAPI и ffmpeg
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /srv
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
COPY seed_media seed_media
ENV PUBLIC_DEMO=true DEV_MODE=true
# без внешней базы демо-данные берутся из образа, чтобы сервер просыпался быстро
RUN python -c "from app.seed import seed_if_empty; seed_if_empty()"
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-80}"]
