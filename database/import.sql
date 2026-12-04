DECLARE @lock int;
EXEC @lock = sp_getapplock @Resource='MELO.catalogue', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=15000;
IF @lock < 0 THROW 51000, 'Import concurrent', 1;
IF COL_LENGTH('dbo.Artiste','mbid') IS NULL ALTER TABLE dbo.Artiste ADD mbid uniqueidentifier NULL;
IF COL_LENGTH('dbo.Album','mbid') IS NULL ALTER TABLE dbo.Album ADD mbid uniqueidentifier NULL;
IF COL_LENGTH('dbo.Album','genre_musicbrainz') IS NULL ALTER TABLE dbo.Album ADD genre_musicbrainz nvarchar(100) NULL;
IF COL_LENGTH('dbo.Album','date_musicbrainz') IS NULL ALTER TABLE dbo.Album ADD date_musicbrainz varchar(10) NULL;
IF COL_LENGTH('dbo.Artiste','type_mb') IS NULL ALTER TABLE dbo.Artiste ADD type_mb nvarchar(40), debut_mb varchar(10), lieu_mb nvarchar(150);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.Artiste') AND name='UX_Artiste_mbid')
    CREATE UNIQUE INDEX UX_Artiste_mbid ON dbo.Artiste(mbid) WHERE mbid IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.Album') AND name='UX_Album_mbid')
    CREATE UNIQUE INDEX UX_Album_mbid ON dbo.Album(mbid) WHERE mbid IS NOT NULL;

DECLARE @artists int, @albums int, @tracks int;
DECLARE @added TABLE (id int, mbid uniqueidentifier);
SELECT * INTO #artists FROM OPENJSON(@snapshot)
WITH (mbid uniqueidentifier '$.id', name nvarchar(100) '$.name', country nvarchar(100) '$.country', albums nvarchar(max) AS JSON);

INSERT dbo.Artiste(mbid,nom_artiste,pays)
SELECT mbid,name,country FROM #artists s
WHERE NOT EXISTS (SELECT 1 FROM dbo.Artiste a WHERE a.mbid=s.mbid OR a.nom_artiste=s.name);
SET @artists=@@ROWCOUNT;

UPDATE a SET type_mb=COALESCE(a.type_mb,d.artist_type),
             debut_mb=COALESCE(a.debut_mb,d.began),lieu_mb=COALESCE(a.lieu_mb,d.area)
FROM dbo.Artiste a JOIN OPENJSON(@details) j ON TRY_CONVERT(uniqueidentifier,j.[key])=a.mbid
CROSS APPLY OPENJSON(j.value) WITH (artist_type nvarchar(40) '$.type', began varchar(10) '$.begin', area nvarchar(150) '$.beginArea') d
WHERE (a.type_mb IS NULL AND d.artist_type IS NOT NULL) OR (a.debut_mb IS NULL AND d.began IS NOT NULL)
   OR (a.lieu_mb IS NULL AND d.area IS NOT NULL);

-- Reuse an unambiguous legacy artist. Never modify their fields.
SELECT r.*, a.id_artiste INTO #releases FROM #artists s
CROSS APPLY (SELECT MIN(id_artiste) id_artiste FROM dbo.Artiste
             WHERE mbid=s.mbid OR (mbid IS NULL AND nom_artiste=s.name)
             HAVING COUNT(*)=1) a
CROSS APPLY OPENJSON(s.albums) WITH (
    group_mbid uniqueidentifier '$.group', mbid uniqueidentifier '$.id', title nvarchar(150) '$.title', released varchar(10) '$.date',
    cover bit '$.cover', tracks nvarchar(max) AS JSON) r;

IF NOT EXISTS (SELECT 1 FROM dbo.Genre WHERE nom_genre=N'Non renseigné')
    INSERT dbo.Genre(nom_genre) VALUES(N'Non renseigné');
INSERT dbo.Album(mbid,titre_album,date_sortie,pochette,id_genre,id_artiste)
OUTPUT inserted.id_album, inserted.mbid INTO @added
SELECT r.mbid,r.title,CASE WHEN LEN(released)=10 THEN TRY_CONVERT(date,released,23) END,
       CASE WHEN cover=1 THEN CONCAT('https://coverartarchive.org/release/',LOWER(CONVERT(varchar(36),r.mbid)),'/front-250') END,
       g.id_genre,r.id_artiste
FROM #releases r CROSS JOIN dbo.Genre g
WHERE g.nom_genre=N'Non renseigné' AND NOT EXISTS
    (SELECT 1 FROM dbo.Album a WHERE a.mbid=r.mbid OR (a.id_artiste=r.id_artiste AND a.titre_album=r.title));
SET @albums=@@ROWCOUNT;

-- Complete an empty legacy edition only when artist, title and known date components agree.
UPDATE a SET mbid=r.mbid
OUTPUT inserted.id_album, inserted.mbid INTO @added
FROM dbo.Album a JOIN #releases r ON a.id_artiste=r.id_artiste AND a.titre_album=r.title
    AND LEN(r.released) IN (4,7,10)
    AND LEFT(CONVERT(char(10),a.date_sortie,23),LEN(r.released))=r.released
WHERE a.mbid IS NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Morceau m WHERE m.id_album=a.id_album)
  AND NOT EXISTS (SELECT 1 FROM dbo.Album b WHERE b.mbid=r.mbid)
  AND (SELECT COUNT(*) FROM dbo.Album b WHERE b.id_artiste=a.id_artiste AND b.titre_album=a.titre_album)=1
  AND (SELECT COUNT(*) FROM #releases b WHERE b.id_artiste=r.id_artiste AND b.title=r.title)=1;

-- Source-only columns stay separate from editable genre and date fields.
UPDATE a SET genre_musicbrainz=COALESCE(a.genre_musicbrainz,g.value),
             date_musicbrainz=COALESCE(a.date_musicbrainz,r.released)
FROM dbo.Album a JOIN #releases r ON a.mbid=r.mbid
LEFT JOIN OPENJSON(@genres) g ON TRY_CONVERT(uniqueidentifier,g.[key])=r.group_mbid
WHERE (a.genre_musicbrainz IS NULL AND g.value IS NOT NULL)
   OR (a.date_musicbrainz IS NULL AND r.released IS NOT NULL);

INSERT dbo.Morceau(titre_morceau,duree,numero_piste,id_album)
SELECT JSON_VALUE(t.value,'$.title'),CAST(JSON_VALUE(t.value,'$.seconds') AS int),CAST(t.[key] AS int)+1,a.id
FROM #releases r JOIN @added a ON a.mbid=r.mbid CROSS APPLY OPENJSON(r.tracks) t;
SET @tracks=@@ROWCOUNT;
SELECT @artists artistes_ajoutes,@albums albums_ajoutes,@tracks morceaux_ajoutes,
    (SELECT COUNT(*) FROM dbo.Artiste) artistes_total,(SELECT COUNT(*) FROM dbo.Album) albums_total,
    (SELECT COUNT(*) FROM dbo.Morceau) morceaux_total;
