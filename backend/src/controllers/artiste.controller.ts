import { Request, Response } from "express";
import { pool } from "../config/database";

export const getArtistes = async (req: Request, res: Response) => {
    try {
        const result = await pool.request().query(`
            SELECT *
            FROM Artiste
            ORDER BY nom_artiste
        `);

        res.json(result.recordset);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Erreur lors de la récupération des artistes"
        });
    }
};



export const getArtisteById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({
                message: "Identifiant artiste invalide"
            });
        }

        const artiste = await pool.request()
            .input("id", id)
            .query(`
                SELECT *
                FROM Artiste
                WHERE id_artiste = @id
            `);

        if (artiste.recordset.length === 0) {
            return res.status(404).json({
                message: "Artiste introuvable"
            });
        }

        const albums = await pool.request()
            .input("id", id)
            .query(`
                SELECT *
                FROM Album
                WHERE id_artiste = @id
                ORDER BY date_sortie DESC
            `);

        return res.json({
            ...artiste.recordset[0],
            albums: albums.recordset
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Erreur lors de la récupération de l'artiste"
        });
    }
};