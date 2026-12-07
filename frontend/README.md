
# MELO — Explore. Discover. Share.

MELO est une plateforme communautaire musicale développée dans le cadre du projet transversal de deuxième année à l'EPSI Montpellier.

## 1. Membres du projet

- Bayane KOUISS
- Imane HNIBIZA

## 2. Fonctionnalités

- Catalogue d'artistes, d'albums et de morceaux
- Recherche et filtres
- Inscription et connexion
- Gestion des favoris
- Création de playlists publiques et privées
- Publication de notes et d'avis
- Espace d'administration sécurisé
- Intégration de l'API MusicBrainz

## 3. Technologies utilisées

- Frontend : Angular 21, TypeScript, HTML et CSS
- Backend : Node.js, Express et TypeScript
- Base de données : Microsoft SQL Server 2022
- Authentification : JWT et bcrypt
- Environnement : Docker
- Versionnement : Git et GitHub

## 4. Prérequis

Avant de lancer le projet, installer :

- Node.js 24 LTS : https://nodejs.org/
- Git : https://git-scm.com/
- Docker Desktop : https://www.docker.com/products/docker-desktop/
- Visual Studio Code (facultatif) : https://code.visualstudio.com/

Vérifier les installations :

```powershell
node -v
npm -v
git --version
docker --version
```

## 5. Récupération du projet

```powershell
git clone https://github.com/bayane34/Projet-Transversal-Bayane-Imane-MELO.git
cd Projet-Transversal-Bayane-Imane-MELO
```

## 6. Installation de la base de données

Démarrer Docker Desktop.

Créer un conteneur SQL Server 2022 :

```powershell
docker run -d --name melo-sqlserver -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=VotreMotDePasseFort!" -p 127.0.0.1:1435:1433 -v melo-data:/var/opt/mssql mcr.microsoft.com/mssql/server:2022-latest
```

Remplacer le mot de passe par un mot de passe personnel suffisamment complexe.

Vérifier que le conteneur fonctionne :

```powershell
docker ps
docker logs --tail 30 melo-sqlserver
```

Attendre que SQL Server ait terminé son démarrage.

Exécuter ensuite les scripts SQL présents dans le dossier `database`, en respectant leur ordre d'initialisation, afin de créer la base MELO, ses tables et ses données.

Si le conteneur existe déjà, il suffit de le démarrer :

```powershell
docker start melo-sqlserver
```

## 7. Configuration du backend

Depuis la racine du projet :

```powershell
cd backend
npm install
```

Créer un fichier `.env` dans le dossier `backend` :

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=1435
DB_USER=sa
DB_PASSWORD=VotreMotDePasseFort!
DB_NAME=MELO
JWT_SECRET=VotreCleSecretePersonnelle
```

Le mot de passe doit correspondre à celui utilisé lors de la création du conteneur SQL Server.

Utiliser une clé JWT longue, aléatoire et personnelle.

Le fichier `.env` ne doit pas être publié sur GitHub.

## 8. Démarrage du backend

Dans le premier terminal :

```powershell
npm run dev
```

L'API est accessible à l'adresse :

http://localhost:3000

Pour vérifier son fonctionnement :

http://localhost:3000/api/health

## 9. Installation et démarrage du frontend

Ouvrir un deuxième terminal depuis la racine du projet :

```powershell
cd frontend
npm install
npm start
```

L'application est accessible à l'adresse :

http://localhost:4200

Les deux terminaux doivent rester ouverts pendant l'utilisation de MELO.

## 10. Architecture du projet

```text
MELO/
├── frontend/       Interface Angular
├── backend/        API REST Express
├── database/       Scripts SQL
└── README.md       Documentation
```

Le frontend communique avec le backend grâce à des requêtes HTTP. Le backend interroge SQL Server et renvoie les données au format JSON.

## 11. Résolution des problèmes

### Erreur de connexion SQL Server

Vérifier que Docker Desktop est démarré et que le conteneur SQL Server fonctionne.

```powershell
docker ps
Test-NetConnection 127.0.0.1 -Port 1435
```

Vérifier également les paramètres du fichier `.env`.

Si SQL Server vient de démarrer, attendre la fin de son initialisation avant de relancer le backend.

### Dépendances manquantes

Exécuter `npm install` dans le dossier concerné.

## 12. Sources

- Angular : https://angular.dev/
- Node.js : https://nodejs.org/
- Express : https://expressjs.com/
- SQL Server : https://learn.microsoft.com/sql/
- MusicBrainz : https://musicbrainz.org/
- Docker : https://docs.docker.com/

---

Projet transversal — EPSI Montpellier — B2 — 2026/2027
