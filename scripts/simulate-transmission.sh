#!/usr/bin/env bash
# Simule un cycle de transmission mobile (ping + fan-out POST) via curl.
# Utile pour valider le contrat sans lancer Expo.
#
# Usage :
#   bash scripts/simulate-transmission.sh "<lien_ingestion>" <uuid_numerique> [uuid_geo]
#
# Exemple (sortie du script E2E backend) :
#   bash scripts/simulate-transmission.sh \
#     "http://localhost:8080/v1/mesures/{objetId}?apiKey=dev_..." \
#     "{paramNumId}" "{paramGeoId}"

set -euo pipefail

INGEST_URL="${1:?Lien d'ingestion requis}"
PARAM_NUM="${2:?UUID parametre numerique requis}"
PARAM_GEO="${3:-}"

if ! command -v jq >/dev/null 2>&1; then
    echo "jq requis." >&2
    exit 1
fi

if [[ "$INGEST_URL" == *"?"* ]]; then
    BASE="${INGEST_URL%%\?*}"
    QUERY="${INGEST_URL#*\?}"
    PING_URL="${BASE}/ping?${QUERY}"
else
    PING_URL="${INGEST_URL%/}/ping"
fi

echo "==> Ping"
curl -sf "$PING_URL" | jq .

echo "==> Mesure numerique"
curl -sf -X POST "$INGEST_URL" \
    -H 'Content-Type: application/json' \
    -d "{
      \"parametreId\": \"${PARAM_NUM}\",
      \"valeur\": 22.5,
      \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",
      \"metadonnees\": { \"plateforme\": \"script\", \"capteurId\": \"batterie\" }
    }" | jq .

if [ -n "$PARAM_GEO" ]; then
    echo "==> Mesure geospatiale"
    curl -sf -X POST "$INGEST_URL" \
        -H 'Content-Type: application/json' \
        -d "{
          \"parametreId\": \"${PARAM_GEO}\",
          \"valeur\": { \"lat\": 48.8566, \"lng\": 2.3522 },
          \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\"
        }" | jq .
fi

echo "OK — cycle mobile simule."
