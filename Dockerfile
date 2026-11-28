# Build the Vite app, then serve dist/ with nginx on Cloud Run's $PORT.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
# VITE_* values are baked in at build time (.env is not in git). Override with --build-arg.
ARG VITE_API_BASE_URL=https://menu-card-api-226065065879.asia-south1.run.app/api
ARG VITE_WEBSOCKET_URL=https://menu-card-api-226065065879.asia-south1.run.app/api/websocket/orders
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_WEBSOCKET_URL=$VITE_WEBSOCKET_URL
RUN npm run build

FROM nginx:1.27-alpine
ENV PORT=8080
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
