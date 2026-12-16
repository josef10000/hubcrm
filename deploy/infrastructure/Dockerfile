FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --chmod=444 *.mjs ./
USER node
CMD ["node", "server.mjs"]
