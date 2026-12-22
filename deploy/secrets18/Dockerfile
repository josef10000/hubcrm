FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
WORKDIR /opt/hub-bridge
COPY bridge.mjs ./
USER node
ENV HUB_BRIDGE_CONTAINER=1
EXPOSE 8188
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8188/health').then(r=>process.exit(r.ok?0:1))"]
CMD ["node","bridge.mjs"]
