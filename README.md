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

## Catalogue pour la démonstration

Le catalogue public est consacré au rap français et francophone. Son instantané MusicBrainz comprend **56 artistes, 160 éditions et 2 657 pistes**. La base locale vérifiée, qui inclut les entrées de démonstration antérieures, affiche **56 artistes, 161 albums et 2 659 morceaux** dans cette sélection. La sélection est définie dans `frontend/src/app/rap-fr.json` et ses éditions MusicBrainz sont conservées dans `database/rap-fr.json`. Le fonds musical antérieur reste accessible depuis les favoris, les playlists existantes et les liens directs. Les fichiers JSON dans `database` permettent de reconstruire le catalogue hors ligne. Les fichiers audio ne sont pas inclus. Pour une base MELO existante, depuis `backend` avec sa configuration habituelle :

```powershell
npm run build
npm run catalogue:import
npm start
```

Dans un deuxième terminal, depuis `frontend`, lancer `npm start` puis ouvrir http://localhost:4200. Sur un nouveau poste, exécuter `npm ci` dans chaque dossier et préparer SQL Server avec le schéma indiqué plus haut. Une base déjà initialisée nécessite uniquement l’import. La commande affiche les ajouts validés et les totaux de la base. Un second passage du même instantané ajoute zéro ligne.

L’import utilise une transaction SQL Server, un verrou applicatif et des index uniques sur les identifiants MusicBrainz. Il complète uniquement les colonnes de provenance vides des lignes importées. Un artiste local homonyme unique peut recevoir des albums. Une correspondance ambiguë est ignorée. Une édition locale vide peut recevoir ses titres si artiste, titre et composantes connues de la date concordent sans ambiguïté. Les pistes sont créées avec leur nouvelle édition, dans l’ordre des supports. Les préférences, comptes, avis et playlists restent attachés à leurs identifiants. Le pays est celui associé à l’artiste par MusicBrainz. Une date partielle garde sa précision dans la fiche. Les champs biographiques et photographiques dépendent des contributions locales.

### Sources et droits

Les identifiants des artistes, éditions, groupes de parution et pistes permettent de retracer la sélection. Les noms, lieux, dates, titres et durées proviennent des données principales de MusicBrainz (CC0). Les étiquettes de genre de `database/genres.json` proviennent des contributions des utilisateurs de MusicBrainz. Cette sélection dérivée est distribuée sous CC BY-NC-SA 3.0. Pour chaque groupe de parution, le collecteur retient le genre ayant le plus de votes positifs. Les genres édités dans MELO sont prioritaires. [Licences MusicBrainz](https://musicbrainz.org/doc/About/Data_License) · [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/)

Lorsque MusicBrainz signale une couverture avant dans Cover Art Archive, sa miniature est proposée dans le catalogue. MELO référence la miniature distante par identifiant d’édition. Les images restent soumises aux droits de leurs titulaires. Les écrans du catalogue disposent d’un visuel générique local en cas d’indisponibilité. [Cover Art Archive](https://coverartarchive.org/)

Pour reprendre la collecte depuis la racine, exécuter successivement les commandes ci-dessous. Les scripts réutilisent leurs sauvegardes. Une requête à la fois, avec au moins 1,15 seconde entre les départs et temporisation en cas de surcharge. [Règles de débit MusicBrainz](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting)

```powershell
python -B database/collect.py
python -B database/collect_rap.py
python -B database/collect_genres.py
python -B database/collect_artists.py
```

### Vérifications et soutenance

Depuis `frontend`, utiliser `npm test -- --watch=false` et `npm run build`. Depuis `backend`, utiliser `npm run build`, puis `npm test` avec une instance SQL locale autorisant la création d’une base de test. Le test démarre l’API sur un port libre, crée une base temporaire dédiée et la supprime à la fin. Il rejoue l’import avec un favori, un avis et une playlist privée puis contrôle leur contenu et l’accès au dashboard.

Pour le MCD, les relations métier restent les mêmes. Reporter dans le dictionnaire physique les MBID uniques filtrés et les colonnes descriptives de provenance de `Artiste` et `Album` figurant dans `database/import.sql`. Pour l’oral, ouvrir une fiche artiste depuis l’accueil, suivre une édition vers sa source, rechercher un titre dans une playlist puis afficher les compteurs SQL dans l’administration.
