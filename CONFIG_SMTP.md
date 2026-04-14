# Configuration SMTP - Formulaire de Contact

## ⚠️ Le SMTP ne fonctionne pas ? C'est NORMAL en développement !

Le formulaire de contact a besoin d'un serveur SMTP configuré pour envoyer des emails. En développement local, **c'est normal que ça ne fonctionne pas** si vous n'avez pas configuré de serveur SMTP.

## 🔧 Configuration requise

Pour que les emails fonctionnent, vous devez configurer les paramètres SMTP dans le fichier `.env`.

### Option 1 : Utiliser Gmail (Recommandé pour les tests)

#### Étapes :

1. **Activer la validation en 2 étapes** sur votre compte Gmail
   - Aller sur https://myaccount.google.com/security
   - Activer la "Validation en 2 étapes"

2. **Créer un mot de passe d'application**
   - Aller sur https://myaccount.google.com/apppasswords
   - Sélectionner "Autre (nom personnalisé)"
   - Entrer "BRA Website"
   - Copier le mot de passe généré (16 caractères)

3. **Configurer `.env`** :
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=votre-email@gmail.com
   SMTP_PASSWORD=votre_mot_de_passe_app_16_caracteres
   CONTACT_EMAIL=pro.handdevil@gmail.com
   ```

4. **Redémarrer le serveur**
   ```bash
   # Arrêter avec Ctrl+C
   npm start
   ```

### Option 2 : Utiliser Outlook/Hotmail

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=votre-email@outlook.fr
SMTP_PASSWORD=votre_mot_de_passe
CONTACT_EMAIL=pro.handdevil@gmail.com
```

### Option 3 : Utiliser un service SMTP dédié

Pour la production, il est recommandé d'utiliser un service SMTP professionnel :

#### SendGrid (Gratuit jusqu'à 100 emails/jour)
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=votre_api_key_sendgrid
CONTACT_EMAIL=pro.handdevil@gmail.com
```

#### Mailgun
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@votre-domaine.mailgun.org
SMTP_PASSWORD=votre_mot_de_passe_mailgun
CONTACT_EMAIL=pro.handdevil@gmail.com
```

#### Brevo (ex-Sendinblue) - Gratuit jusqu'à 300 emails/jour
```env
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=votre-email@example.com
SMTP_PASSWORD=votre_cle_smtp_brevo
CONTACT_EMAIL=pro.handdevil@gmail.com
```

## 🧪 Tester l'envoi d'email

### 1. Démarrer le serveur
```bash
npm run dev
```

### 2. Aller sur le site
```
http://localhost:3000
```

### 3. Remplir le formulaire de contact
- Nom : Test
- Email : votre-email@example.com
- Téléphone : 06 12 34 56 78
- Message : Test d'envoi

### 4. Vérifier la réception
L'email devrait arriver à : **pro.handdevil@gmail.com**

### 5. Vérifier les logs
Si ça ne fonctionne pas, regarder les logs du serveur :
```bash
# Les logs s'affichent dans le terminal où tourne npm run dev
```

Vous devriez voir :
```
✓ Email envoyé: { messageId: '...' }
```

Ou en cas d'erreur :
```
✗ Erreur envoi email: [détails de l'erreur]
```

## 🐛 Dépannage

### Erreur "Authentication failed"

**Cause** : Identifiants SMTP incorrects

**Solution** :
- Vérifier que `SMTP_USER` et `SMTP_PASSWORD` sont corrects
- Pour Gmail : utiliser un mot de passe d'application (pas votre mot de passe Gmail)
- Vérifier qu'il n'y a pas d'espaces avant/après dans `.env`

### Erreur "Connection timeout"

**Cause** : Impossible de se connecter au serveur SMTP

**Solution** :
- Vérifier que `SMTP_HOST` et `SMTP_PORT` sont corrects
- Vérifier votre connexion internet
- Vérifier que votre firewall n'bloque pas le port 587

### Erreur "Self-signed certificate"

**Cause** : Problème de certificat SSL

**Solution** :
```env
SMTP_SECURE=false
```

### Email reçu dans les spams

**Solution** :
- En production, configurer SPF, DKIM et DMARC pour votre domaine
- Utiliser un service SMTP professionnel (SendGrid, Mailgun, Brevo)

### Le formulaire se soumet mais rien ne se passe

**Vérifier** :
1. Ouvrir la console du navigateur (F12)
2. Aller dans l'onglet "Network"
3. Soumettre le formulaire
4. Regarder la requête `POST /api/contact`
5. Vérifier la réponse

Si vous voyez une erreur 500 ou 400, les logs du serveur vous donneront plus de détails.

## 📧 Format de l'email reçu

Voici à quoi ressemblera l'email reçu :

```
De : votre-email@example.com (via SMTP_USER)
À : pro.handdevil@gmail.com
Sujet : Nouveau message de contact - [Nom du contact]

┌─────────────────────────────────────────┐
│  Nouveau message de contact             │
│  BRA - Bâtiment Rénovation Aménagement  │
└─────────────────────────────────────────┘

Nom : Test
Téléphone : 06 12 34 56 78
Email : contact@example.com

Message :
Bonjour, je souhaiterais obtenir un devis
pour une rénovation complète.

─────────────────────────────────────────
Message reçu via batiment-renovation-amenagement.fr
Date: 17/02/2026 à 21:30
```

## 🔒 Sécurité

### Ne jamais committer le mot de passe SMTP !

✅ **BON** : Stocker dans `.env` (qui est dans `.gitignore`)
```env
SMTP_PASSWORD=mon_mot_de_passe
```

❌ **MAUVAIS** : Mettre en dur dans le code
```javascript
password: 'mon_mot_de_passe' // ❌ NE JAMAIS FAIRE ÇA !
```

### Changer le mot de passe si compromis

Si vous pensez que votre mot de passe SMTP a été exposé :
1. Révoquer immédiatement le mot de passe d'application Gmail
2. En générer un nouveau
3. Mettre à jour `.env`
4. Redémarrer le serveur

## 📝 Checklist de configuration

- [ ] `.env` créé à partir de `.env.example`
- [ ] `SMTP_HOST` configuré
- [ ] `SMTP_PORT` configuré (587 recommandé)
- [ ] `SMTP_USER` configuré
- [ ] `SMTP_PASSWORD` configuré (mot de passe d'app si Gmail)
- [ ] `CONTACT_EMAIL` configuré (pro.handdevil@gmail.com)
- [ ] Serveur redémarré après modification `.env`
- [ ] Test d'envoi effectué
- [ ] Email bien reçu

## 🆘 Toujours pas de solution ?

Si malgré tout ça ne fonctionne pas :

1. **Vérifier les logs du serveur** : erreurs détaillées
2. **Tester avec curl** :
   ```bash
   curl -X POST http://localhost:3000/api/contact \
     -H "Content-Type: application/json" \
     -d '{"name":"Test","email":"test@test.com","message":"Test message"}'
   ```
3. **Contacter le support** :
   - Email : a.bomtemps@outlook.fr
   - Téléphone : 06 69 09 71 59

---

**En résumé** : Le SMTP ne fonctionnera QUE si vous configurez correctement les paramètres dans `.env`. C'est normal que ça ne marche pas "out of the box" car chaque projet utilise son propre serveur email.
