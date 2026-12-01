import { Response } from 'express';
import sql from 'mssql';
import { pool } from '../config/database';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getFavorisAlbums = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {

    try {

        const idUtilisateur = req.utilisateur!.id_utilisateur;

        const result = await pool.request()
            .input('idUtilisateur', sql.Int, idUtilisateur)
            .query(`
                SELECT
                    Album.*,
                    Artiste.nom_artiste,
                    Genre.nom_genre,
                    Favoris_Album.date_ajout
                FROM Favoris_Album
                INNER JOIN Album
                    ON Favoris_Album.id_album = Album.id_album
                INNER JOIN Artiste
                    ON Album.id_artiste = Artiste.id_artiste
                INNER JOIN Genre
                    ON Album.id_genre = Genre.id_genre
                WHERE Favoris_Album.id_utilisateur = @idUtilisateur
                ORDER BY Favoris_Album.date_ajout DESC
            `);

        res.json(result.recordset);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: 'Impossible de récupérer les albums favoris.'
        });
    }
};

export const addFavoriAlbum = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {

    try {

        const idUtilisateur = req.utilisateur!.id_utilisateur;
        const idAlbum = Number(req.params.id);

        if (!Number.isInteger(idAlbum) || idAlbum <= 0 || idAlbum > 2147483647) {
            res.status(400).json({
                message: 'Identifiant album invalide.'
            });
            return;
        }

        const album = await pool.request()
            .input('idAlbum', sql.Int, idAlbum)
            .query(`
                SELECT id_album
                FROM Album
                WHERE id_album = @idAlbum
            `);

        if (album.recordset.length === 0) {
            res.status(404).json({
                message: 'Album introuvable.'
            });
            return;
        }

        await pool.request()
            .input('idUtilisateur', sql.Int, idUtilisateur)
            .input('idAlbum', sql.Int, idAlbum)
            .query(`
                INSERT INTO Favoris_Album (
                    id_utilisateur,
                    id_album
                )
                VALUES (@idUtilisateur, @idAlbum)
            `);

        res.status(201).json({
            message: 'Album ajouté aux favoris.'
        });

    } catch (error: any) {

        if (error.number === 2627 || error.number === 2601) {
            res.status(409).json({
                message: 'Cet album est déjà dans vos favoris.'
            });
            return;
        }

        console.error(error);

        res.status(500).json({
            message: "Impossible d'ajouter cet album aux favoris."
        });
    }
};

export const deleteFavoriAlbum = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {

    try {

        const idUtilisateur = req.utilisateur!.id_utilisateur;
        const idAlbum = Number(req.params.id);

        if (!Number.isInteger(idAlbum) || idAlbum <= 0 || idAlbum > 2147483647) {
            res.status(400).json({
                message: 'Identifiant album invalide.'
            });
            return;
        }

        const result = await pool.request()
            .input('idUtilisateur', sql.Int, idUtilisateur)
            .input('idAlbum', sql.Int, idAlbum)
            .query(`
                DELETE FROM Favoris_Album
                WHERE id_utilisateur = @idUtilisateur
                AND id_album = @idAlbum
            `);

        if (result.rowsAffected[0] === 0) {
            res.status(404).json({
                message: 'Favori introuvable.'
            });
            return;
        }

        res.json({
            message: 'Album retiré des favoris.'
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: 'Impossible de retirer cet album des favoris.'
        });
    }
};

export const getFavorisMorceaux = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {

    try {

        const idUtilisateur = req.utilisateur!.id_utilisateur;

        const result = await pool.request()
            .input('idUtilisateur', sql.Int, idUtilisateur)
            .query(`
                SELECT
                    Morceau.*,
                    Album.titre_album,
                    Album.pochette,
                    Artiste.nom_artiste,
                    Favoris_Morceau.date_ajout
                FROM Favoris_Morceau
                INNER JOIN Morceau
                    ON Favoris_Morceau.id_morceau = Morceau.id_morceau
                INNER JOIN Album
                    ON Morceau.id_album = Album.id_album
                INNER JOIN Artiste
                    ON Album.id_artiste = Artiste.id_artiste
                WHERE Favoris_Morceau.id_utilisateur = @idUtilisateur
                ORDER BY Favoris_Morceau.date_ajout DESC
            `);

        res.json(result.recordset);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: 'Impossible de récupérer les morceaux favoris.'
        });
    }
};

export const addFavoriMorceau = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {

    try {

        const idUtilisateur = req.utilisateur!.id_utilisateur;
        const idMorceau = Number(req.params.id);

        if (!Number.isInteger(idMorceau) || idMorceau <= 0 || idMorceau > 2147483647) {
            res.status(400).json({
                message: 'Identifiant morceau invalide.'
            });
            return;
        }

        const morceau = await pool.request()
            .input('idMorceau', sql.Int, idMorceau)
            .query(`
                SELECT id_morceau
                FROM Morceau
                WHERE id_morceau = @idMorceau
            `);

        if (morceau.recordset.length === 0) {
            res.status(404).json({
                message: 'Morceau introuvable.'
            });
            return;
        }

        await pool.request()
            .input('idUtilisateur', sql.Int, idUtilisateur)
            .input('idMorceau', sql.Int, idMorceau)
            .query(`
                INSERT INTO Favoris_Morceau (
                    id_utilisateur,
                    id_morceau
                )
                VALUES (@idUtilisateur, @idMorceau)
            `);

        res.status(201).json({
            message: 'Morceau ajouté aux favoris.'
        });

    } catch (error: any) {

        if (error.number === 2627 || error.number === 2601) {
            res.status(409).json({
                message: 'Ce morceau est déjà dans vos favoris.'
            });
            return;
        }

        console.error(error);

        res.status(500).json({
            message: "Impossible d'ajouter ce morceau aux favoris."
        });
    }
};

export const deleteFavoriMorceau = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {

    try {

        const idUtilisateur = req.utilisateur!.id_utilisateur;
        const idMorceau = Number(req.params.id);

        if (!Number.isInteger(idMorceau) || idMorceau <= 0 || idMorceau > 2147483647) {
            res.status(400).json({
                message: 'Identifiant morceau invalide.'
            });
            return;
        }

        const result = await pool.request()
            .input('idUtilisateur', sql.Int, idUtilisateur)
            .input('idMorceau', sql.Int, idMorceau)
            .query(`
                DELETE FROM Favoris_Morceau
                WHERE id_utilisateur = @idUtilisateur
                AND id_morceau = @idMorceau
            `);

        if (result.rowsAffected[0] === 0) {
            res.status(404).json({
                message: 'Favori introuvable.'
            });
            return;
        }

        res.json({
            message: 'Morceau retiré des favoris.'
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: 'Impossible de retirer ce morceau des favoris.'
        });
    }
};