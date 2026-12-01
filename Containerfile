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
COPY admin/ /site/admin/
COPY css/ /site/css/
COPY assets/ /site/assets/
RUN ln -s /site/frontend/node_modules /site/node_modules \
    && mkdir -p public/assets \
    && cp -a /site/assets/. public/assets/ \
    && npm run build

FROM node:22-alpine AS web
WORKDIR /site
COPY --from=web-build /site/frontend/dist/ /site/dist/
COPY deploy/web/server.mjs /site/server.mjs
ENV HOST=0.0.0.0 PORT=5173
EXPOSE 5173
CMD ["node", "/site/server.mjs"]
