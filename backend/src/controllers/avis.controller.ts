import { Request, Response } from 'express';
import sql from 'mssql';
import { pool } from '../config/database';
import { AuthRequest } from '../middlewares/auth.middleware';

function idValide(id: number): boolean {
  return Number.isInteger(id) && id > 0 && id <= 2147483647;
}

function avisValide(note: unknown, commentaire: unknown): boolean {
  return typeof note === 'number'
    && Number.isInteger(note)
    && note >= 1
    && note <= 5
    && (commentaire == null ||
        (typeof commentaire === 'string' && commentaire.length <= 2000));
}

// CONSULTER LES AVIS D'UN ALBUM

export async function getAvisAlbum(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!idValide(id)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  try {
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT Avis.*, Utilisateur.pseudo
        FROM Avis
        INNER JOIN Utilisateur
          ON Avis.id_utilisateur = Utilisateur.id_utilisateur
        WHERE Avis.id_album = @id
        ORDER BY Avis.date_publication DESC
      `);

    res.json(result.recordset);
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// NOTE MOYENNE

export async function getStatsAlbum(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!idValide(id)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  try {
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT
          AVG(CAST(note AS DECIMAL(5,2))) AS moyenne,
          COUNT(*) AS nombre_avis
        FROM Avis
        WHERE id_album = @id
      `);

    res.json(result.recordset[0]);
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// MES AVIS

export async function getMesAvis(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const result = await pool.request()
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        SELECT Avis.*, Album.titre_album, Album.pochette,
               Artiste.nom_artiste
        FROM Avis
        INNER JOIN Album ON Avis.id_album = Album.id_album
        INNER JOIN Artiste ON Album.id_artiste = Artiste.id_artiste
        WHERE Avis.id_utilisateur = @user
        ORDER BY Avis.date_publication DESC
      `);

    res.json(result.recordset);
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// PUBLIER UN AVIS

export async function addAvis(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);
  const { note, commentaire } = req.body;

  if (!idValide(id) || !avisValide(note, commentaire)) {
    res.status(400).json({ message: 'Avis invalide.' });
    return;
  }

  try {
    const album = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT id_album FROM Album WHERE id_album = @id');

    if (!album.recordset.length) {
      res.status(404).json({ message: 'Album introuvable.' });
      return;
    }

    await pool.request()
      .input('album', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .input('note', sql.TinyInt, note)
      .input('commentaire', sql.NVarChar(sql.MAX),
        commentaire?.trim() || null)
      .query(`
        INSERT INTO Avis
          (note, commentaire, id_album, id_utilisateur)
        VALUES
          (@note, @commentaire, @album, @user)
      `);

    res.status(201).json({ message: 'Avis publié.' });

  } catch (error: any) {
    if (error.number === 2627 || error.number === 2601) {
      res.status(409).json({
        message: 'Vous avez déjà noté cet album.'
      });
      return;
    }

    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// MODIFIER SON AVIS

export async function updateAvis(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);
  const { note, commentaire } = req.body;

  if (!idValide(id) || !avisValide(note, commentaire)) {
    res.status(400).json({ message: 'Avis invalide.' });
    return;
  }

  try {
    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .input('note', sql.TinyInt, note)
      .input('commentaire', sql.NVarChar(sql.MAX),
        commentaire?.trim() || null)
      .query(`
        UPDATE Avis
        SET note = @note, commentaire = @commentaire
        WHERE id_avis = @id AND id_utilisateur = @user
      `);

    if (!result.rowsAffected[0]) {
      res.status(404).json({ message: 'Avis introuvable.' });
      return;
    }

    res.json({ message: 'Avis modifié.' });
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}

// SUPPRIMER SON AVIS

export async function deleteAvis(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!idValide(id)) {
    res.status(400).json({ message: 'Identifiant invalide.' });
    return;
  }

  try {
    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('user', sql.Int, req.utilisateur!.id_utilisateur)
      .query(`
        DELETE FROM Avis
        WHERE id_avis = @id AND id_utilisateur = @user
      `);

    if (!result.rowsAffected[0]) {
      res.status(404).json({ message: 'Avis introuvable.' });
      return;
    }

    res.json({ message: 'Avis supprimé.' });
  } catch {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
}