# 🗺️ Dépannage Google Maps

## Le problème que vous rencontrez

Vous voyez ce message :
```
Carte temporairement indisponible
BRA intervient dans un rayon de 190 km autour d'Auriol (13390)
```

## 🔍 Diagnostic

### Étape 1 : Ouvrir la console du navigateur

1. **Ouvrir le site** : http://localhost:3000
2. **Appuyer sur F12** (ou Cmd+Option+I sur Mac)
3. **Aller dans l'onglet "Console"**
4. **Scroller vers le bas** et chercher les messages d'erreur

### Étape 2 : Identifier l'erreur

Vous devriez voir un de ces messages :

#### Erreur A : "Google Maps API non chargée"
```
❌ Google Maps API non chargée
```
**Cause** : Le script Google Maps ne s'est pas chargé

**Solutions** :
1. Vérifier votre connexion internet
2. Vérifier que la clé API est bien dans `index.html` (ligne 536)
3. Recharger la page (Ctrl+R ou Cmd+R)

#### Erreur B : "RefererNotAllowedMapError"
```
Google Maps JavaScript API error: RefererNotAllowedMapError
```
**Cause** : La clé API a des restrictions de domaine incorrectes

**Solution** :
1. Aller sur https://console.cloud.google.com/
2. APIs & Services → Credentials
3. Cliquer sur votre clé API
4. Dans "Application restrictions" :
   - Sélectionner "HTTP referrers (web sites)"
   - Ajouter : `http://localhost:3000/*`
   - Ajouter : `https://batiment-renovation-amenagement.fr/*`
5. Sauvegarder
6. Attendre 5 minutes (propagation)
7. Recharger la page

#### Erreur C : "ApiNotActivatedMapError"
```
Google Maps JavaScript API error: ApiNotActivatedMapError
```
**Cause** : L'API "Maps JavaScript API" n'est pas activée

**Solution** :
1. Aller sur https://console.cloud.google.com/
2. Sélectionner votre projet
3. Menu hamburger → APIs & Services → Library
4. Rechercher "Maps JavaScript API"
5. Cliquer dessus
6. Cliquer sur "ENABLE"
7. Attendre 2-3 minutes
8. Recharger la page

#### Erreur D : "InvalidKeyMapError"
```
Google Maps JavaScript API error: InvalidKeyMapError
```
**Cause** : La clé API est invalide

**Solution** :
1. Vérifier que la clé dans `index.html` ligne 536 est correcte
2. Copier-coller à nouveau depuis Google Cloud Console
3. Vérifier qu'il n'y a pas d'espaces avant/après
4. Régénérer une nouvelle clé si nécessaire

## ✅ Checklist de vérification

### 1. Vérifier la clé API

**Ouvrir** : `/frontend/public/index.html`

**Ligne 533** devrait contenir :
```javascript
window.GOOGLE_MAPS_API_KEY = 'AIzaSyBcrZODLUcp6vq6KUzho74wjyHXcMwrzhc';
```

**Ligne 536** devrait contenir :
```html
<script async defer src="https://maps.googleapis.com/maps/api/js?key=AIzaSyBcrZODLUcp6vq6KUzho74wjyHXcMwrzhc&callback=initMap&language=fr"></script>
```

✅ **Les deux clés doivent être identiques !**

### 2. Vérifier que l'API est activée

1. Aller sur : https://console.cloud.google.com/apis/dashboard
2. Vérifier que **"Maps JavaScript API"** apparaît dans la liste
3. Le statut doit être "Enabled" (vert)

### 3. Vérifier les restrictions de clé

1. Aller sur : https://console.cloud.google.com/apis/credentials
2. Cliquer sur votre clé API
3. **Application restrictions** :
   - Option 1 (développement) : "None" (pas de restriction)
   - Option 2 (recommandé) : "HTTP referrers" avec :
     - `http://localhost:3000/*`
     - `http://127.0.0.1:3000/*`
     - `https://batiment-renovation-amenagement.fr/*`
4. **API restrictions** :
   - "Restrict key"
   - Cocher uniquement "Maps JavaScript API"

### 4. Vérifier les quotas

1. Aller sur : https://console.cloud.google.com/google/maps-apis/quotas
2. Vérifier que vous n'avez pas dépassé le quota gratuit
3. Google Maps offre 200€/mois de crédit gratuit (≈ 28,000 chargements de carte)

### 5. Vérifier la facturation (Important !)

**Google Maps nécessite une carte bancaire enregistrée**, même pour l'utilisation gratuite.

1. Aller sur : https://console.cloud.google.com/billing
2. Vérifier qu'un compte de facturation est lié à votre projet
3. Si non :
   - Cliquer sur "Link a billing account"
   - Ajouter une carte bancaire
   - **Rassurez-vous** : Vous ne serez pas facturé si vous restez sous le quota gratuit (200€/mois)

## 🔧 Solution rapide : Régénérer la clé

Si rien ne fonctionne, régénérez une nouvelle clé :

### 1. Créer une nouvelle clé API

```bash
# Sur Google Cloud Console
1. https://console.cloud.google.com/apis/credentials
2. "+ CREATE CREDENTIALS"
3. "API key"
4. Copier la clé générée
```

### 2. Mettre à jour index.html

Remplacer dans **2 endroits** (lignes 533 et 536) :
```html
<!-- Ligne 533 -->
window.GOOGLE_MAPS_API_KEY = 'VOTRE_NOUVELLE_CLE';

<!-- Ligne 536 -->
<script async defer src="https://maps.googleapis.com/maps/api/js?key=VOTRE_NOUVELLE_CLE&callback=initMap&language=fr"></script>
```

### 3. Configurer la nouvelle clé

1. Pas de restriction (pour tester)
2. API restrictions : "Maps JavaScript API" uniquement
3. Sauvegarder

### 4. Tester

```bash
# Redémarrer le serveur
npm run dev
```

Aller sur http://localhost:3000 et vérifier la section "Zone d'intervention"

## 🧪 Test manuel de la clé API

Pour vérifier si votre clé fonctionne, testez-la directement :

```html
<!-- Créer un fichier test-map.html -->
<!DOCTYPE html>
<html>
<head>
  <title>Test Google Maps</title>
  <style>
    #map { height: 400px; width: 100%; }
  </style>
</head>
<body>
  <h1>Test Google Maps API</h1>
  <div id="map"></div>

  <script>
    function initMap() {
      const map = new google.maps.Map(document.getElementById('map'), {
        center: { lat: 43.365878, lng: 5.615770 },
        zoom: 10
      });
      alert('✓ Google Maps fonctionne !');
    }
  </script>

  <script async defer
    src="https://maps.googleapis.com/maps/api/js?key=AIzaSyBcrZODLUcp6vq6KUzho74wjyHXcMwrzhc&callback=initMap">
  </script>
</body>
</html>
```

1. Créer ce fichier
2. L'ouvrir dans le navigateur
3. Si la carte s'affiche → la clé fonctionne
4. Si erreur → regarder la console

## 📞 Support Google

Si vraiment rien ne fonctionne :

1. **Documentation officielle** : https://developers.google.com/maps/documentation/javascript/error-messages
2. **Status Google Maps** : https://status.cloud.google.com/
3. **Forum Google Maps** : https://stackoverflow.com/questions/tagged/google-maps

## 🔍 Logs de débogage améliorés

Le fichier `google-maps.js` a été mis à jour avec des logs détaillés :

```javascript
🗺️ Initialisation Google Maps...
✓ Google Maps API détectée
✓ Carte créée avec succès
✓ Marqueur ajouté
✓ Cercle de 150km créé
✓ Google Maps initialisé avec succès
```

Si vous ne voyez pas ces logs, c'est qu'il y a un problème avant le chargement.

## 💡 Astuce

En attendant que Google Maps fonctionne, le site affiche automatiquement :
- Un message clair
- La zone d'intervention
- Un lien vers Google Maps externe

**Le site reste totalement fonctionnel** même sans la carte interactive !

## ✅ Ma clé fonctionne maintenant, que faire ?

1. Vérifier que la carte s'affiche correctement
2. Vérifier le cercle de 150km (zone dorée)
3. Cliquer sur le marqueur pour voir l'info bulle
4. Tester le zoom et la navigation

---

**Besoin d'aide ?**
- Email : a.bomtemps@outlook.fr
- Téléphone : 06 69 09 71 59
