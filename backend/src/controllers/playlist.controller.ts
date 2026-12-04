import { Response } from 'express';
import sql from 'mssql';
import { pool } from '../config/database';
import { AuthRequest } from '../middlewares/auth.middleware';

function idValide(id: number): boolean {
  return Number.isInteger(id) && id > 0 && id <= 2147483647;
}

function playlistValide(body: any): boolean {
  return typeof body?.nom_playlist === 'string'
    && body.nom_playlist.trim().length > 0
    && body.nom_playlist.trim().length <= 100
    && typeof body.visibilite === 'boolean'
    && (
      body.description_playlist == null ||
      (
        typeof body.description_playlist === 'string' &&
        body.description_playlist.length <= 2000
      )
    );
}

// MES PLAYLISTS

export async function getMesPlaylists(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const result = await pool.request()
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        SELECT Playlist.*,
          (
            SELECT COUNT(*)
            FROM Composer
            WHERE Composer.id_playlist = Playlist.id_playlist
          ) AS nombre_morceaux
        FROM Playlist
        WHERE id_utilisateur = @user
        ORDER BY date_creation DESC
      `);

    res.json(result.recordset);
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// CREER UNE PLAYLIST

export async function createPlaylist(
  req: AuthRequest,
  res: Response
): Promise<void> {

  if (!playlistValide(req.body)) {
    res.status(400).json({ message: 'Playlist invalide.' });
    return;
  }

  const {
    nom_playlist,
    description_playlist,
    visibilite
  } = req.body;

  try {
    const result = await pool.request()
      .input('nom', sql.NVarChar(100), nom_playlist.trim())
      .input('description', sql.NVarChar(sql.MAX),
        description_playlist?.trim() || null)
      .input('visibilite', sql.Bit, visibilite)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        INSERT INTO Playlist
          (nom_playlist, description_playlist,
           visibilite, id_utilisateur)
        OUTPUT INSERTED.id_playlist
        VALUES
          (@nom, @description, @visibilite, @user)
      `);

    res.status(201).json({
      message: 'Playlist créée.',
      id_playlist: result.recordset[0].id_playlist
    });

  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// DETAIL D'UNE PLAYLIST

export async function getPlaylist(
  req: AuthRequest,
  res: Response
): Promise<void> {

  const id = Number(req.params.id);

  if (!idValide(id)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  try {
    const playlist = await pool.request()
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur?.id_utilisateur ?? null)
      .query(`
        SELECT Playlist.*, Utilisateur.pseudo
        FROM Playlist
        INNER JOIN Utilisateur
          ON Playlist.id_utilisateur = Utilisateur.id_utilisateur
        WHERE id_playlist = @id
          AND (
            Playlist.id_utilisateur = @user
            OR visibilite = 1
          )
      `);

    if (!playlist.recordset.length) {
      res.status(404).json({ message: 'Playlist introuvable.' });
      return;
    }

    const morceaux = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT Morceau.*, Album.titre_album,
               Album.pochette, Artiste.nom_artiste,
               Composer.position_
        FROM Composer
        INNER JOIN Morceau
          ON Composer.id_morceau = Morceau.id_morceau
        INNER JOIN Album
          ON Morceau.id_album = Album.id_album
        INNER JOIN Artiste
          ON Album.id_artiste = Artiste.id_artiste
        WHERE Composer.id_playlist = @id
        ORDER BY Composer.position_
      `);

    res.json({
      ...playlist.recordset[0],
      morceaux: morceaux.recordset
    });

  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// MODIFIER UNE PLAYLIST

export async function updatePlaylist(
  req: AuthRequest,
  res: Response
): Promise<void> {

  const id = Number(req.params.id);

  if (!idValide(id) || !playlistValide(req.body)) {
    res.status(400).json({ message: 'Playlist invalide.' });
    return;
  }

  const {
    nom_playlist,
    description_playlist,
    visibilite
  } = req.body;

  try {
    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .input('nom', sql.NVarChar(100), nom_playlist.trim())
      .input('description', sql.NVarChar(sql.MAX),
        description_playlist?.trim() || null)
      .input('visibilite', sql.Bit, visibilite)
      .query(`
        UPDATE Playlist
        SET nom_playlist = @nom,
            description_playlist = @description,
            visibilite = @visibilite
        WHERE id_playlist = @id
          AND id_utilisateur = @user
      `);

    if (!result.rowsAffected[0]) {
      res.status(404).json({ message: 'Playlist introuvable.' });
      return;
    }

    res.json({ message: 'Playlist modifiée.' });

  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// SUPPRIMER UNE PLAYLIST

export async function deletePlaylist(
  req: AuthRequest,
  res: Response
): Promise<void> {

  const id = Number(req.params.id);

  if (!idValide(id)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

    const verification = await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        SELECT id_playlist
        FROM Playlist WITH (UPDLOCK, HOLDLOCK)
        WHERE id_playlist = @id
          AND id_utilisateur = @user
      `);

    if (!verification.recordset.length) {
      await transaction.rollback();
      res.status(404).json({ message: 'Playlist introuvable.' });
      return;
    }

    await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .query(`
        DELETE FROM Composer
        WHERE id_playlist = @id
      `);

    await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        DELETE FROM Playlist
        WHERE id_playlist = @id
          AND id_utilisateur = @user
      `);

    await transaction.commit();

    res.json({ message: 'Playlist supprimée.' });

  } catch {
    try {
      await transaction.rollback();
    } catch {}

    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// AJOUTER UN MORCEAU

export async function addMorceau(
  req: AuthRequest,
  res: Response
): Promise<void> {

  const id = Number(req.params.id);
  const morceau = Number(req.params.morceau);

  if (!idValide(id) || !idValide(morceau)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

    const verification = await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        SELECT id_playlist
        FROM Playlist WITH (UPDLOCK, HOLDLOCK)
        WHERE id_playlist = @id
          AND id_utilisateur = @user
      `);

    if (!verification.recordset.length) {
      await transaction.rollback();
      res.status(404).json({ message: 'Playlist introuvable.' });
      return;
    }

    const existence = await new sql.Request(transaction)
      .input('morceau', sql.Int, morceau)
      .query(`
        SELECT id_morceau FROM Morceau
        WHERE id_morceau = @morceau
      `);

    if (!existence.recordset.length) {
      await transaction.rollback();
      res.status(404).json({ message: 'Morceau introuvable.' });
      return;
    }

    await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .input('morceau', sql.Int, morceau)
      .query(`
        INSERT INTO Composer
          (id_playlist, id_morceau, position_)
        SELECT
          @id,
          @morceau,
          ISNULL(MAX(position_), 0) + 1
        FROM Composer
        WHERE id_playlist = @id
      `);

    await transaction.commit();

    res.status(201).json({
      message: 'Morceau ajouté à la playlist.'
    });

  } catch (error: any) {
    try {
      await transaction.rollback();
    } catch {}

    if (error.number === 2627 || error.number === 2601) {
      res.status(409).json({
        message: 'Ce morceau est déjà dans la playlist.'
      });
      return;
    }

    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// RETIRER UN MORCEAU

export async function deleteMorceau(
  req: AuthRequest,
  res: Response
): Promise<void> {

  const id = Number(req.params.id);
  const morceau = Number(req.params.morceau);

  if (!idValide(id) || !idValide(morceau)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  try {
    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('morceau', sql.Int, morceau)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        DELETE Composer
        FROM Composer
        INNER JOIN Playlist
          ON Composer.id_playlist = Playlist.id_playlist
        WHERE Composer.id_playlist = @id
          AND Composer.id_morceau = @morceau
          AND Playlist.id_utilisateur = @user
      `);

    if (!result.rowsAffected[0]) {
      res.status(404).json({ message: 'Morceau introuvable.' });
      return;
    }

    res.json({ message: 'Morceau retiré.' });

  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// PLAYLISTS PUBLIQUES

export async function getPlaylistsPubliques(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const result = await pool.request()
      .query(`
        SELECT Playlist.*, Utilisateur.pseudo,
          (
            SELECT COUNT(*)
            FROM Composer
            WHERE Composer.id_playlist = Playlist.id_playlist
          ) AS nombre_morceaux
        FROM Playlist
        INNER JOIN Utilisateur
          ON Playlist.id_utilisateur = Utilisateur.id_utilisateur
        WHERE visibilite = 1
        ORDER BY date_creation DESC
      `);

    res.json(result.recordset);
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

export async function reorderMorceaux(
  req: AuthRequest,
  res: Response
): Promise<void> {

  const id = Number(req.params.id);
  const ids = req.body?.morceaux;

  if (
    !idValide(id) ||
    !Array.isArray(ids) ||
    !ids.every(idValide) ||
    new Set(ids).size !== ids.length
  ) {
    res.status(400).json({ message: 'Ordre invalide.' });
    return;
  }

  const transaction = new sql.Transaction(pool);

  try {

    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

    const verification = await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        SELECT id_playlist
        FROM Playlist WITH (UPDLOCK, HOLDLOCK)
        WHERE id_playlist = @id
          AND id_utilisateur = @user
      `);

    if (!verification.recordset.length) {
      await transaction.rollback();
      res.status(404).json({ message: 'Playlist introuvable.' });
      return;
    }

    const result = await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .query(`
        SELECT id_morceau, position_
        FROM Composer WITH (UPDLOCK, HOLDLOCK)
        WHERE id_playlist = @id
      `);

    const actuels = result.recordset.map(m => m.id_morceau);

    if (
      actuels.length !== ids.length ||
      !ids.every(id => actuels.includes(id))
    ) {
      await transaction.rollback();
      res.status(400).json({
        message: 'La liste des morceaux est invalide.'
      });
      return;
    }

    const maximum = Math.max(
      0,
      ...result.recordset.map(m => m.position_)
    );

    // Positions temporaires pour éviter les doublons SQL

    for (let i = 0; i < ids.length; i++) {

      await new sql.Request(transaction)
        .input('playlist', sql.Int, id)
        .input('morceau', sql.Int, ids[i])
        .input('position', sql.Int, maximum + i + 1)
        .query(`
          UPDATE Composer
          SET position_ = @position
          WHERE id_playlist = @playlist
            AND id_morceau = @morceau
        `);
    }

    // Attribution des positions définitives

    for (let i = 0; i < ids.length; i++) {

      await new sql.Request(transaction)
        .input('playlist', sql.Int, id)
        .input('morceau', sql.Int, ids[i])
        .input('position', sql.Int, i + 1)
        .query(`
          UPDATE Composer
          SET position_ = @position
          WHERE id_playlist = @playlist
            AND id_morceau = @morceau
        `);
    }

    await transaction.commit();

    res.json({ message: 'Ordre modifié.' });

  } catch {

    try {
      await transaction.rollback();
    } catch {}

    res.status(500).json({ message: 'Erreur serveur.' });
  }
}