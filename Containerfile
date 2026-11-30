FROM node:22-alpine AS api
WORKDIR /app/api
COPY api/package.json api/package-lock.json ./
RUN npm ci
COPY api/ ./
COPY frontend/public/stories.json /app/frontend/public/stories.json
ENV HOST=0.0.0.0 PORT=8181
EXPOSE 8181
CMD ["/bin/sh", "-c", "npm run setup && npm start"]

FROM node:22-alpine AS web-build
WORKDIR /site/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY css/ /site/css/
COPY assets/ /site/assets/
RUN mkdir -p public/assets && cp -a /site/assets/. public/assets/ && npm run build

FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=web-build /site/frontend/dist/ /srv/
