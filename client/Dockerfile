# ---- Build stage ----
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# VITE_API_URL viene passato come build-arg in modo che il frontend sappia
# dove si trova l'API a runtime (configurabile per ogni deploy)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ---- Runtime stage (Nginx) ----
FROM nginx:1.25-alpine

# Rimuovi configurazione default di nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copia la nostra configurazione nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia i file buildati da Vite
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
