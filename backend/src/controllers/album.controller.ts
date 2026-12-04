import { Request, Response } from "express";
import { pool } from "../config/database";

function catalogueGenre<T extends { nom_genre: string; genre_musicbrainz?: string }>(album: T) {
    if (album.nom_genre === 'Non renseigné' && album.genre_musicbrainz) {
        return { ...album, nom_genre: album.genre_musicbrainz };
    }
    return album;
}

export const getAlbums = async (req: Request, res: Response) => {
    try {
        const result = await pool.request().query(`
            SELECT Album.*, Artiste.nom_artiste, Genre.nom_genre
            FROM Album
            INNER JOIN Artiste
                ON Album.id_artiste = Artiste.id_artiste
            INNER JOIN Genre
                ON Album.id_genre = Genre.id_genre
            ORDER BY Album.titre_album
        `);

        res.json(result.recordset.map(catalogueGenre));

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la récupération des albums"
        });
    }
};

export const getAlbumById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({
                message: "Identifiant album invalide"
            });
        }

        const album = await pool.request()
            .input("id", id)
            .query(`
                SELECT Album.*, Artiste.nom_artiste, Genre.nom_genre
                FROM Album
                INNER JOIN Artiste
                    ON Album.id_artiste = Artiste.id_artiste
                INNER JOIN Genre
                    ON Album.id_genre = Genre.id_genre
                WHERE Album.id_album = @id
            `);

        if (album.recordset.length === 0) {
            return res.status(404).json({
                message: "Album introuvable"
            });
        }

        const morceaux = await pool.request()
            .input("id", id)
            .query(`
                SELECT *
                FROM Morceau
                WHERE id_album = @id
                ORDER BY numero_piste, id_morceau
            `);

        return res.json({
            ...catalogueGenre(album.recordset[0]),
            morceaux: morceaux.recordset
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Erreur lors de la récupération de l'album"
        });
    }
};
