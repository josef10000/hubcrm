FROM node:22-alpine
RUN apk add --no-cache ffmpeg
COPY play9.mjs library17.mjs diagnostics.mjs server.mjs adapter.mjs ingest.mjs monitor.mjs /app/
USER node
