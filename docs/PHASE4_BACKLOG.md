# Phase 4 — Optimisations (backlog alignement mobile)

> Complète les phases 1–3 (contrat `/v1/mesures`, client mobile, E2E).

## Livré

| Item | Statut |
|------|--------|
| Persistance `wasTransmitting` + reprise avec `autoRestart` | ✅ |
| Affichage `alertesDeclenchees` dans les logs de transmission | ✅ |

## Backlog

| Item | Côté | Priorité | Notes |
|------|------|----------|-------|
| Endpoint batch `POST /v1/mesures/{id}/lot` | Backend | P2 | Si >10 mesures/cycle ou perf batterie insuffisante |
| File d'attente locale + retry | Mobile | P2 | Hors scope PoC actuel |
| Scan QR code (lien d'envoi) | Mobile | P3 | `expo-camera` / barcode |
| Rate limiting par appareil | Backend | P3 | Protection abus clé API |

## Critères pour activer le batch backend

- Mesures/cycle > 10 en conditions réelles, ou
- Latence réseau mesurée > 2 s/cycle avec fan-out actuel (concurrence 3)
