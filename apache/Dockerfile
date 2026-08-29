FROM node:18-alpine AS frontend-builder
WORKDIR /app

# Copy React package files and install dependencies
COPY ../frontend/package*.json ./
RUN npm install

# Copy React source code and build production files
COPY ../frontend/ .
RUN npm run build





FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y apache2 \
    procps \
    sed \
    gawk \
    grep \
    nano \
    less \
    curl \
    iputils-ping \
    dnsutils \
    iproute2 \
    net-tools \
    netcat-openbsd \
    tcpdump \
    traceroute \
    strace \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Copy site configuration and enable Apache modules
COPY ./apache/mystoredb.conf /etc/apache2/sites-available/mystoredb.conf
RUN a2enmod proxy proxy_http rewrite && \
    a2dissite 000-default.conf && \
    a2ensite mystoredb.conf

# Copy compiled React build assets into Apache's default web directory
COPY --from=frontend-builder /app/dist /var/www/html/

EXPOSE 80

CMD ["apachectl", "-D", "FOREGROUND"]