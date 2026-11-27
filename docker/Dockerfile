# syntax=docker/dockerfile:1
ARG BASE=ubuntu:24.04@sha256:a853f94d226358a79c740cfc7bce0c289748f3fe3488d921d038ccd752c61b60

FROM ${BASE} AS release
COPY MesthiBot.AppImage /tmp/MesthiBot.AppImage
WORKDIR /tmp
RUN chmod 0700 MesthiBot.AppImage \
  && ./MesthiBot.AppImage --appimage-extract >/dev/null \
  && chmod -R u+rwX,go=rX squashfs-root \
  && test -x squashfs-root/resources/hosting/mesthibot-container

FROM ${BASE}
ARG DEBIAN_FRONTEND=noninteractive
COPY --from=release /tmp/squashfs-root/resources/hosting/packages.txt /tmp/squashfs-root/resources/hosting/optional-packages.txt /tmp/
RUN apt-get update \
  && sed -e '/^#/d' -e '/^$/d' -e '/^apparmor$/d' /tmp/packages.txt /tmp/optional-packages.txt \
    | xargs apt-get install --yes --no-install-recommends \
      fonts-noto-cjk git less openssh-client procps ripgrep tini unzip xz-utils \
  && rm -rf /var/lib/apt/lists/* /tmp/packages.txt /tmp/optional-packages.txt
RUN userdel --remove ubuntu \
  && useradd --uid 1000 --user-group --home-dir /data --create-home --shell /bin/bash mesthibot \
  && install -d -o mesthibot -g mesthibot -m 0700 /run/mesthibot
RUN install -d -m 0755 /var/lib/mesthibot-update/requests /var/lib/mesthibot-update/status
COPY --from=release /tmp/squashfs-root /opt/MesthiBot/app
RUN install -d -m 0755 /opt/MesthiBot/hosted \
  && printf 'container\n' >/opt/MesthiBot/hosted/mode \
  && ln -s /opt/MesthiBot/app/resources/hosting/mesthibot /usr/local/bin/mesthibot

ARG VERSION=unknown
ARG REVISION=unknown
LABEL org.opencontainers.image.title=MesthiBot \
  org.opencontainers.image.source=https://github.com/arumora-id/MesthiBot \
  org.opencontainers.image.licenses=PolyForm-Noncommercial-1.0.0 \
  org.opencontainers.image.version=${VERSION} \
  org.opencontainers.image.revision=${REVISION}
ENV LANG=C.UTF-8 XDG_RUNTIME_DIR=/run/mesthibot
ENV PATH=${PATH}:/data/.local/bin
USER mesthibot
WORKDIR /data
VOLUME /data
STOPSIGNAL SIGTERM
ENTRYPOINT ["/usr/bin/tini", "--", "/opt/MesthiBot/app/resources/hosting/mesthibot-container"]
