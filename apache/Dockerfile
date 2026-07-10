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
    && apt-get clean


COPY ./mystoredb.conf /etc/apache2/sites-available/mystoredb.conf
RUN a2enmod proxy proxy_http && \
    a2dissite 000-default.conf && \
    a2ensite mystoredb.conf
EXPOSE 80
CMD ["apachectl", "-D", "FOREGROUND"]
