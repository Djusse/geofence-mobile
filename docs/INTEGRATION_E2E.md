# Intégration mobile ↔ backend — validation E2E

Ce guide complète l’alignement des phases 1–2 (ping `/v1`, URL canonique, fan-out mobile).

## Prérequis

- API Yowfencer démarrée (`./start.sh` dans `geofence-api/`)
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
- [ ] *(Phase 1+)* Scanner le QR **Configuration mobile** affiché sur la même page

### Étape B — Configurer l’app mobile

- [ ] Copier `.env.example` → `.env` et définir `EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true` (tests locaux)
- [ ] Relancer Expo après modification du `.env`
- [ ] Onboarding → coller le lien HTTPS complet (prod) ou `http://10.0.2.2:8080/...` (émulateur Android)
- [ ] **Ou** scanner le QR (lien seul ou JSON `geofence-mobile-config` v1 — voir §6)
- [ ] **Tester la connexion** → doit afficher « Connexion réussie » (automatique après scan JSON v1)
- [ ] Mapper chaque capteur actif vers l’UUID du paramètre correspondant *(automatique si JSON v1)*
- [ ] Activer les capteurs souhaités (GPS, batterie, etc.) *(pré-activés si `activer: true` dans le QR)*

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

## 6. Scan QR — payload `geofence-mobile-config` v1

Spec partagée (Phase 0) :

| Côté | Fichier |
|------|---------|
| Web (génération) | `Yowfencer Frontend/src/lib/mobile-qr-config.ts` |
| Mobile (parsing) | `geofence-mobile/utils/mobileQrConfigParser.ts` |
| Mobile (application) | `geofence-mobile/services/config/applyMobileQrConfig.ts` |

### Format JSON encodé dans le QR

```json
{
  "v": 1,
  "schema": "geofence-mobile-config",
  "generatedAt": "2026-07-04T09:00:00.000Z",
  "objet": { "id": "uuid", "nom": "Mon Téléphone" },
  "lienEnvoi": "https://…/v1/mesures/{objetId}?apiKey=dev_…",
  "capteursCatalogue": [
    {
      "capteurId": "gps_position",
      "parametreId": "uuid-param",
      "parametreNom": "position",
      "type": "GEOSPATIAL",
      "activer": true
    }
  ],
  "capteursFictifs": [
    {
      "parametreId": "uuid-humidite",
      "parametreNom": "humidite",
      "type": "NUMERIQUE",
      "unite": "%",
      "activer": true
    }
  ]
}
```

**Absents volontairement :** `frequencySeconds` par capteur, `transmissionIntervalSeconds` (intervalle global = Réglages mobile, défaut 30 s).

### Ordre de parsing mobile

1. JSON + `schema === "geofence-mobile-config"` → import complet (`applyMobileQrConfig`)
2. URL canonique seule → lien d’envoi uniquement (comportement legacy)
3. Sinon → erreur « QR non reconnu »

### Test manuel Phase 0 (sans QR visuel)

1. Sur le web, construire le JSON via `buildMobileQrConfigPayload()` (ou copier un exemple ci-dessus avec de vrais UUID).
2. Dans l’app mobile, scanner le QR depuis l’onboarding (**Scanner QR code**) ou coller le JSON dans le presse-papiers puis **Coller**.
3. Vérifier : lien enregistré, UUID mappés, capteurs fictifs créés, test connexion automatique, onboarding terminé si succès.

### Tests automatisés

```bash
cd geofence-mobile
npm test -- mobileQrConfigParser applyMobileQrConfig qrImportMessages
```

```bash
cd "../Geofence Frontend"
npm test
```

---

## 7. Scénario E2E QR v1 — validation Phase 3

Scénario de référence pour valider le parcours complet web → scan → transmission.

### Préparation web

- [ ] API démarrée (`./start.sh` dans `geofence-api/`)
- [ ] Frontend démarré (`npm run dev` dans `Yowfencer Frontend/`)
- [ ] Compte particulier connecté au dashboard
- [ ] Objet créé avec **3 paramètres actifs** :

| Nom paramètre | Type | Résultat attendu dans le QR |
|---------------|------|-----------------------------|
| `position` | GEOSPATIAL | Capteur catalogue `gps_position` |
| `batterie` | NUMERIQUE | Capteur catalogue `batterie` |
| `humidite` | NUMERIQUE (unité `%`) | Capteur **fictif** simulé |

- [ ] Onglet **Appareil** ouvert → carte **Configuration mobile** visible
- [ ] Listes sous le QR :
  - **Capteurs natifs configurés** : `position`, `batterie`
  - **Capteurs fictifs qui seront créés** : `humidite`
- [ ] Avertissement sécurité (clé API) affiché

### Configuration mobile

- [ ] `.env` mobile : `EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true` (dev local)
- [ ] `EXPO_PUBLIC_MOCK_CONNECTIVITY` **non** défini (test réel)
- [ ] Expo relancé après modification du `.env`
- [ ] Onboarding → **Scanner QR code** → scanner le QR web
- [ ] Toast : *Configuration importée : 2 capteurs catalogue, 1 capteur fictif*
- [ ] Test connexion : **Connexion réussie** (automatique)
- [ ] Redirection vers le dashboard mobile (onboarding terminé)

### Vérifications post-scan (mobile)

- [ ] Onglet **Capteurs** :
  - `position` et `batterie` activés (ou UUID rempli si permission en attente)
  - capteur fictif `humidite` présent avec simulation
- [ ] **Réglages** : lien d'envoi = URL canonique `/v1/mesures/{objetId}?apiKey=…`
- [ ] Intervalle d'envoi = 30 s par défaut (inchangé par le QR)

### Transmission et réception

- [ ] **DÉMARRER LA TRANSMISSION** sur le dashboard mobile
- [ ] Logs : HTTP **200**, `measureCount` ≥ 1
- [ ] Web → fiche objet : dernière mesure mise à jour
- [ ] Historique mesures : valeurs `position`, `batterie`, `humidite` visibles

### Cas de non-régression

| Cas | Action | Attendu |
|-----|--------|---------|
| Lien seul | QR ou collage URL sans JSON | Lien configuré ; mapping manuel possible |
| Regen clé API | Régénérer sur le web | QR mis à jour ; rescanner sur mobile |
| Flux manuel | Coller lien + mapper UUID à la main | Fonctionne comme avant le QR |

### Critères d'acceptation globaux (plan §6)

- [x] QR visible onglet Appareil
- [x] Scan configure le lien d'envoi canonique
- [x] Paramètres reconnus → UUID sur capteurs catalogue
- [x] Paramètres non reconnus → capteurs fictifs
- [x] Aucune fréquence par capteur dans le QR
- [x] URL seule supportée (rétrocompatibilité)
- [x] Flux manuel non régressé
- [x] Avertissement sécurité clé API sur le web

---

## 8. Phase 4 — extensions

| Fonctionnalité | Où |
|----------------|-----|
| Re-scanner le QR (sans reset) | Mobile → **Réglages** → Scanner QR configuration |
| Export PNG | Web → onglet Appareil → Télécharger le QR |
| URL LAN en dev | Web → encart localhost → saisie `http://192.168.x.x:8080/v1/mesures` |
| Intervalle suggéré dans QR | Web → switch « Suggérer l'intervalle d'envoi » (optionnel) |
| Mapping explicite capteur | Web → formulaire paramètre → Capteur mobile (optionnel) |
| Admin plateforme | Bandeau « À intégrer dans votre app utilisateur » à la place du QR ; l'utilisateur final reçoit le QR via l'app plateforme (réponse `POST /v1/instances`, champ `configurationMobile`) |

---

## 9. Scénario B2B2C — instanciation API → QR app plateforme → scan mobile

Parcours **utilisateur final plateforme** (distinct du particulier dashboard §7).

### Prérequis

- [ ] API + template plateforme avec hints mobile (optionnel : `capteurMobileId`, `valeursAutorisees`)
- [ ] Clé API plateforme (`gf_org_…`)
- [ ] App mobile Yowfencer (`EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true` en local)

### Étape A — Instanciation (backend plateforme)

```bash
curl -s -X POST "http://localhost:8080/v1/instances" \
  -H "Authorization: Bearer $PLATFORM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "typeObjetId": "'$TEMPLATE_ID'",
    "nom": "Camion 42",
    "identifiantUtilisateur": "usr_fleet_001",
    "parametres": [
      {
        "nom": "Position",
        "type": "GEOSPATIAL",
        "configuration": { "zonesCercle": [] }
      },
      {
        "nom": "Etat moteur",
        "type": "CHAINE",
        "configuration": {
          "valeursAutorisees": ["ON", "OFF"],
          "valeursDeclenchantes": []
        }
      }
    ]
  }' | jq
```

- [ ] HTTP **201**
- [ ] `configurationMobile.schema` = `geofence-mobile-config`
- [ ] `configurationMobile.capteursCatalogue` contient `gps_position` → paramètre Position
- [ ] `configurationMobile.capteursFictifs` contient Etat moteur avec `valeursPossibles`

Voir aussi : [`GUIDE_UTILISATEUR_PLATEFORME.md`](../../../GUIDE_UTILISATEUR_PLATEFORME.md) §4.2.

### Étape B — QR dans « l'app plateforme » (simulation)

En production, votre UI affiche un QR PNG généré à partir de `configurationMobile`.  
Pour le test manuel sans UI dédiée :

```bash
CONFIG=$(echo "$RESP_BODY" | jq -c '.configurationMobile')
# Coller $CONFIG dans le presse-papiers, ou générer un PNG :
# Node : npx qrcode-terminal "$CONFIG"
# Python : python -c "import json,qrcode; qrcode.make('$CONFIG').save('setup.png')"
```

- [ ] Payload JSON < 2 Ko (sinon fallback lien seul côté web particulier — côté B2B vous contrôlez la taille)

### Étape C — Scan / collage dans l'app Yowfencer

- [ ] Onboarding → **Scanner QR code** ou **Coller** le JSON `configurationMobile`
- [ ] Toast import : catalogue + fictifs configurés
- [ ] Test connexion : **Connexion réussie**
- [ ] Capteurs : Position (GPS) mappée ; Etat moteur en fictif avec valeurs ON/OFF

### Étape D — Transmission

- [ ] Démarrer la transmission mobile
- [ ] Mesures visibles sur le dashboard (objet instancié)

### Non-régression

| Parcours | Vérification |
|----------|----------------|
| Particulier dashboard | QR onglet Appareil inchangé (§7) |
| Lien seul B2B | `dispositif.lienEnvoi` seul → saisie manuelle mobile OK |
| Admin plateforme dashboard | Bandeau, pas de QR (§8) |
