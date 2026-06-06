# Intégration mobile ↔ backend — validation E2E

Ce guide complète l’alignement des phases 1–2 (ping `/v1`, URL canonique, fan-out mobile).

## Prérequis

- API Geofence démarrée (`./start.sh` dans `geofence-api/`)
- Frontend web (optionnel, pour copier l’URL depuis la page Appareil)
- App mobile Expo (`npx expo start` dans `geofence-mobile/`)
- **Sans mock** : ne pas définir `EXPO_PUBLIC_MOCK_CONNECTIVITY=true`
- **Test local Docker** : copier `.env.example` → `.env` et activer `EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true` (autorise `http://localhost` et `http://10.0.2.2`)

## 1. Validation automatisée (backend seul)

Attendre l’API puis lancer le scénario complet :

```bash
cd geofence-api
bash tests/endpoints/run_mobile_e2e.sh http://localhost:8080
```

Ou manuellement :

```bash
cd geofence-api
bash tests/endpoints/wait_for_api.sh http://localhost:8080
bash tests/endpoints/test_v1_device_ingestion_e2e.sh http://localhost:8080
```

Simulation du cycle mobile **sans Expo** (depuis `geofence-mobile/`) :

```bash
bash scripts/simulate-transmission.sh \
  "http://localhost:8080/v1/mesures/{objetId}?apiKey=dev_..." \
  "{uuidNumerique}" "{uuidGeo}"
```

Le script :

1. Crée un utilisateur + plateforme + objet via `/v1`
2. Récupère `cleApi` et crée des paramètres NUMERIQUE + GEOSPATIAL
3. Teste `GET /v1/mesures/{id}/ping`
4. Envoie deux mesures (`POST /v1/mesures/{id}?apiKey=`)
5. Vérifie l’historique `GET /v1/objets/{id}/mesures`
6. Valide les erreurs 401 / 403
7. Affiche le **lien mobile** et les UUID paramètres à mapper

## 2. Parcours manuel mobile

### Étape A — Préparer côté web

- [ ] Se connecter au dashboard
- [ ] Créer un objet surveillé
- [ ] Ajouter au moins un paramètre **NUMERIQUE** (ex. température) et un **GEOSPATIAL** (ex. position)
- [ ] Ouvrir la page **Appareil** → copier l’URL :
  `https://…/v1/mesures/{objetId}?apiKey=dev_…`

### Étape B — Configurer l’app mobile

- [ ] Copier `.env.example` → `.env` et définir `EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true` (tests locaux)
- [ ] Relancer Expo après modification du `.env`
- [ ] Onboarding → coller le lien HTTPS complet (prod) ou `http://10.0.2.2:8080/...` (émulateur Android)
- [ ] **Tester la connexion** → doit afficher « Connexion réussie »
- [ ] Mapper chaque capteur actif vers l’UUID du paramètre correspondant
- [ ] Activer les capteurs souhaités (GPS, batterie, etc.)

### Étape C — Transmission

- [ ] Démarrer la transmission depuis le dashboard mobile
- [ ] Vérifier les logs : HTTP **200**, `measureCount` > 0
- [ ] Sur le web : dernière valeur objet mise à jour
- [ ] Historique mesures visible (`GET /v1/objets/{id}/mesures`)

### Étape D — Cas d’erreur

| Action | Résultat attendu mobile |
|--------|------------------------|
| Mauvaise clé API dans le lien | Test connexion → erreur 401 |
| Appareil désactivé (web) | Transmission stoppée, log 403 |
| Pas de réseau | Log « Hors ligne », notification après 3 échecs |
| UUID paramètre invalide | Capteur ignoré (pas d’envoi) |

## 3. Format de lien attendu

```
https://{host}/v1/mesures/{objetId}?apiKey={cleApi}
```

Formats **non supportés** :

- `?objetId=` en query (ancien frontend)
- Batch `{ mesures: [...] }` (ancien client mobile)

## 4. Payload par mesure (backend)

```json
{
  "parametreId": "uuid",
  "valeur": 24.5,
  "timestamp": "2026-06-06T10:30:00.000Z",
  "metadonnees": { "plateforme": "android", "version": "1.0.0", "capteurId": "batterie" }
}
```

Géospatial : `"valeur": { "lat": 48.85, "lng": 2.35 }`

## 5. Mode développement sans backend

```bash
EXPO_PUBLIC_MOCK_CONNECTIVITY=true npx expo start
```

Les IDs `sim_{capteurId}` sont auto-générés ; aucun appel réseau n’est effectué.
