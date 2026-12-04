# MELO

Catalogue musical Angular, API Express et base SQL Server.

## Démarrage local

1. Démarrer SQL Server, puis créer une base `MELO` vide si nécessaire. Sur une nouvelle base, exécuter `database/schema.sql`, puis `database/seed.sql` avec un client SQL Server. Garder la base existante si elle contient des données de travail.
2. Configurer `backend/.env` avec les paramètres de l’instance locale.

```dotenv
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=1435
DB_NAME=MELO
DB_USER=sa
DB_PASSWORD=remplacer_par_le_mot_de_passe_local
JWT_SECRET=remplacer_par_un_secret_long_et_aleatoire
```

3. Lancer l’API dans un terminal PowerShell.

```powershell
Set-Location backend
npm ci
npm run dev
```

4. Lancer Angular dans un deuxième terminal, depuis la racine du dépôt.

```powershell
Set-Location frontend
npm ci
npm start
```

Ouvrir http://localhost:4200. L’API se vérifie sur http://localhost:3000/api/health.

## Démonstration administrateur

Inscrire un compte dédié à la démonstration via l’application. Avec le client SQL local, attribuer le rôle à ce compte uniquement en remplaçant l’adresse dans la requête.

```sql
UPDATE Utilisateur
SET role = 'ROLE_ADMIN'
WHERE email = N'admin-demo@example.test';
```

Se reconnecter pour obtenir le nouveau rôle. Le lien **Administration** donne accès aux statistiques, au catalogue et à la modération. Pour ajouter un artiste depuis MusicBrainz, lancer une recherche dans la rubrique **Artistes**, choisir un résultat, vérifier les champs préremplis, puis enregistrer. La recherche nécessite Internet. La base locale reste la source du catalogue affiché aux visiteurs.

## Vérification de la version de production

Depuis `frontend`, lancer `npm run build`. En mode production, servir le dossier `dist/frontend/browser` avec un serveur qui renvoie `index.html` pour les routes Angular et utiliser le port 4200 pour conserver l’origine autorisée par l’API locale.
