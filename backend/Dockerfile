FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY app.js ./
COPY plugins/ ./plugins/
COPY routes/ ./routes/
COPY services/ ./services/
USER node
EXPOSE 3000
CMD ["./node_modules/.bin/fastify", "start", "-l", "info", "-a", "0.0.0.0", "app.js"]
