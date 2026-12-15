FROM node:24-bookworm-slim AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
COPY backend/app/skills.json /app/backend/app/skills.json
RUN npm run build

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home --uid 10001 pilot
COPY backend/app ./app
COPY backend/alembic.ini ./
COPY backend/migrations ./migrations
COPY --from=web /app/frontend/dist /app/frontend/dist
USER pilot
EXPOSE 8000
CMD ["sh","-c","alembic upgrade head && exec uvicorn app.production:app --host 0.0.0.0 --port 8000 --no-server-header --limit-concurrency 80"]
