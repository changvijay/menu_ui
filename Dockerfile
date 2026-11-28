# Used by the Dockerfile-based Cloud Run trigger; Buildpacks trigger uses `npm start` instead.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY server.js index.js package.json ./
# server.js listens on $PORT (Cloud Run sets it, e.g. 8000 or 8080).
CMD ["node", "server.js"]
