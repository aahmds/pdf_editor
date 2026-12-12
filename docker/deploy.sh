#!/usr/bin/env bash
# Soltana deploy script — run from /opt/pdf_editor on the server.
# Pulls latest code, rebuilds the image, and replaces the running container
# without exposing any new public port (Caddy fronts it on :443).

set -euo pipefail

APP_NAME="pdf-editor"
IMAGE_TAG="${APP_NAME}:latest"
HOST_PORT="${HOST_PORT:-8090}"   # internal port, bound to 127.0.0.1 only
CONTAINER_PORT=8080
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> Repo dir: ${REPO_DIR}"
cd "${REPO_DIR}"

echo "==> Pulling latest from git"
git fetch --quiet
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse @{u})
if [[ "${LOCAL}" == "${REMOTE}" ]]; then
  echo "    already at ${LOCAL:0:7} (no pull needed)"
else
  git pull --ff-only
  echo "    updated ${LOCAL:0:7} → $(git rev-parse --short HEAD)"
fi

# Version déployée : tag git exact (ex. v1.0.0) ou, à défaut, tag le plus
# proche + commits + sha (ex. v1.0.0-3-gabc1234)
git fetch --quiet --tags
VERSION=$(git describe --tags --always)
echo "==> Version ${VERSION}"

# Étiquette de version seulement sur un tag exact (sinon les images
# intermédiaires s'accumuleraient : prune ne retire que les images sans tag)
TAG_ARGS=(-t "${IMAGE_TAG}")
if git describe --tags --exact-match >/dev/null 2>&1; then
  TAG_ARGS+=(-t "${APP_NAME}:${VERSION}")
fi
echo "==> Building image ${IMAGE_TAG} (version ${VERSION})"
docker build --pull "${TAG_ARGS[@]}" .

echo "==> Stopping previous container (if any)"
docker rm -f "${APP_NAME}" 2>/dev/null || true

echo "==> Starting new container on 127.0.0.1:${HOST_PORT}"
docker run -d \
  --name "${APP_NAME}" \
  --restart unless-stopped \
  --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=16m \
  --tmpfs /var/cache/nginx:rw,noexec,nosuid,size=64m \
  --tmpfs /var/run:rw,noexec,nosuid,size=2m \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --memory 256m \
  --cpus 0.5 \
  -p "127.0.0.1:${HOST_PORT}:${CONTAINER_PORT}" \
  "${IMAGE_TAG}"

echo "==> Pruning dangling images"
docker image prune -f >/dev/null

echo "==> Health check"
for i in 1 2 3 4 5; do
  if curl -sf "http://127.0.0.1:${HOST_PORT}/healthz" >/dev/null; then
    echo "    ok ($(date +%H:%M:%S))"
    docker ps --filter "name=${APP_NAME}" --format "    {{.Names}}: {{.Status}}"
    echo "    deployed ${VERSION}"
    exit 0
  fi
  sleep 1
done

echo "    !! container did not respond to /healthz" >&2
docker logs --tail 40 "${APP_NAME}"
exit 1
