# Phase 4 — Optimisations (backlog alignement mobile)

> Complète les phases 1–3 (contrat `/v1/mesures`, client mobile, E2E).

## Livré

| Item | Statut |
|------|--------|
| Persistance `wasTransmitting` + reprise avec `autoRestart` | ✅ |
| Affichage `alertesDeclenchees` dans les logs de transmission | ✅ |
| Endpoint batch `POST /v1/mesures/{id}/lot` | ✅ Backend |
| Option mobile `EXPO_PUBLIC_USE_BATCH_INGESTION` | ✅ |
| Scan QR code (onboarding) | ✅ `expo-camera` |

## Backlog

| Item | Côté | Priorité | Notes |
|------|------|----------|-------|
| File d'attente locale + retry | Mobile | P2 | Hors scope PoC actuel |
| Rate limiting par appareil | Backend | P3 | Protection abus clé API |
| QR code sur écran Réglages | Mobile | P3 | Réutiliser `QrLinkScannerModal` |

## Batch ingestion

**Backend** : `POST /v1/mesures/{objetId}/lot?apiKey=`  
Body : `{ "mesures": [ { parametreId, valeur, timestamp?, metadonnees? }, ... ] }`  
Response : `{ accepte, alertesDeclenchees, echecs: [{ parametreId, message }] }`  
Max 50 mesures par lot.

**Mobile** : activer dans `.env` :

```bash
EXPO_PUBLIC_USE_BATCH_INGESTION=true
```

Par défaut le fan-out (1 POST/mesure) reste actif.

## Scan QR

Bouton « Scanner QR code » sur l’étape lien d’envoi (iOS/Android).  
Nécessite la permission caméra (`NSCameraUsageDescription` / `CAMERA`).
