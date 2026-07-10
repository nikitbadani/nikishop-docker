FROM python:3.12-slim

RUN apt-get update && apt-get install -y \
    gcc \
    pkg-config \
    libmariadb-dev \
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
    && rm -rf /var/lib/apt/lists/*


WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 5000
CMD ["python", "app.py"]