FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb

ARG HERMES_REF=90f5ed2c426c6eb41f8975d243e4f697033ee760
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates git python3 python3-venv build-essential ffmpeg \
    && rm -rf /var/lib/apt/lists/* \
    && git init /opt/hermes \
    && git -C /opt/hermes remote add origin https://github.com/NousResearch/hermes-agent.git \
    && git -C /opt/hermes fetch --depth=1 origin "${HERMES_REF}" \
    && git -C /opt/hermes checkout --detach FETCH_HEAD \
    && python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir /opt/hermes \
    && groupadd --gid 10001 hub \
    && useradd --uid 10001 --gid hub --create-home hub \
    && mkdir -p /data && chown hub:hub /data

ENV PATH="/opt/venv/bin:${PATH}" \
    HUB_DATA_DIR=/data \
    PORT=8787 \
    HERMES_BIN=/opt/venv/bin/hermes
WORKDIR /app
COPY --chown=hub:hub package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund
COPY --chown=hub:hub *.mjs ./
USER 10001:10001
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s CMD node -e "fetch('http://127.0.0.1:8787/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "gateway.mjs"]
