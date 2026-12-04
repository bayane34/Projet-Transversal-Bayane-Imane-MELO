import { Router } from 'express';
import sql from 'mssql';
import { pool } from '../config/database';
import { authenticate, AuthRequest, authorizeAdmin } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticate, authorizeAdmin);
router.use(async (req: AuthRequest, res, next) => {
  const result = await pool.request().input('id', sql.Int, req.utilisateur!.id_utilisateur)
    .query("SELECT 1 FROM Utilisateur WHERE id_utilisateur = @id AND role = 'ROLE_ADMIN'");
  if (!result.recordset.length) {
    res.status(403).json({ message: 'Accès réservé aux administrateurs.' });
    return;
  }
  next();
});

const resources = {
  artistes: { table: 'Artiste', id: 'id_artiste', fields: { nom_artiste: 100, pays: -100, biographie: -4000, photo_artiste: -255 } },
  genres: { table: 'Genre', id: 'id_genre', fields: { nom_genre: 50 } },
  albums: { table: 'Album', id: 'id_album', fields: { titre_album: 150, id_artiste: 0, id_genre: 0, pochette: -255, description_album: -4000, date_sortie: 'date' } },
  morceaux: { table: 'Morceau', id: 'id_morceau', fields: { titre_morceau: 150, id_album: 0, duree: 0, numero_piste: 0 } },
  utilisateurs: { table: 'Utilisateur', id: 'id_utilisateur', fields: {}, columns: 'id_utilisateur, pseudo, email, role' },
  playlists: { table: 'Playlist', id: 'id_playlist', fields: {}, where: 'WHERE visibilite = 1' },
  avis: { table: 'Avis', id: 'id_avis', fields: {} }
} as const;

const isId = (value: number) => Number.isInteger(value) && value > 0 && value <= 2147483647;
router.get('/stats', async (_req, res) => {
  const result = await pool.request().query('SELECT ' + Object.entries(resources)
    .map(([name, resource]) => `(SELECT COUNT(*) FROM ${resource.table} ${'where' in resource ? resource.where : ''}) AS ${name}`)
    .join(', '));
  res.json(result.recordset[0]);
});

let nextMusicBrainzRequest = 0;
router.get('/musicbrainz/artistes', async (req, res) => {
  const name = typeof req.query.nom === 'string' ? req.query.nom.trim() : '';
  if (name.length < 2 || name.length > 100) {
    res.status(400).json({ message: 'Saisissez un nom de 2 à 100 caractères.' });
    return;
  }
  if (Date.now() < nextMusicBrainzRequest) {
    res.status(429).json({ message: 'Attendez une seconde avant de relancer la recherche.' });
    return;
  }
  nextMusicBrainzRequest = Date.now() + 1100;
  const url = new URL('https://musicbrainz.org/ws/2/artist');
  url.search = new URLSearchParams({ query: 'artist:"' + name.replace(/["\\]/g, '\\$&') + '"', fmt: 'json', limit: '8' }).toString();
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'MELO/1.0 (https://github.com/bayane34/Projet-Transversal-Bayane-Imane-MELO)' },
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error('MusicBrainz HTTP ' + response.status);
    const data = await response.json() as { artists: Array<{ id: string; name: string; country?: string; disambiguation?: string }> };
    const regions = new Intl.DisplayNames(['fr'], { type: 'region' });
    res.json(data.artists.map(artist => ({
      id: artist.id,
      nom_artiste: artist.name,
      pays: artist.country ? regions.of(artist.country) ?? artist.country : '',
      precision: artist.disambiguation ?? ''
    })));
  } catch {
    res.status(502).json({ message: 'MusicBrainz est momentanément indisponible.' });
  }
});
for (const [name, resource] of Object.entries(resources)) {
  const { table, id, fields } = resource;
  const where = 'where' in resource ? resource.where : '';
  const columns = 'columns' in resource ? resource.columns : '*';
  router.get('/' + name, async (req, res) => {
    const page = Number(req.query.page ?? 1);
    if (!isId(page) || page > 1000000) {
      res.status(400).json({ message: 'Page invalide.' });
      return;
    }
    const rows = await pool.request().input('offset', sql.Int, (page - 1) * 50)
      .query(`SELECT ${columns} FROM ${table} ${where} ORDER BY ${id} DESC OFFSET @offset ROWS FETCH NEXT 50 ROWS ONLY`);
    res.json(rows.recordset);
  });

  if (Object.keys(fields).length) {
    async function save(req: import('express').Request, res: import('express').Response) {
      const rowId = Number(req.params.id);
      if (req.method === 'PUT' && !isId(rowId)) {
        res.status(400).json({ message: 'Identifiant invalide.' });
        return;
      }
      const request = pool.request();
      for (const [field, rule] of Object.entries(fields)) {
        const value = req.body?.[field];
        const str = typeof value === 'string' ? value.trim() : '';
        if (rule === 'date') {
          const date = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(str) : null;
          if (str && (!date || isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== str)) {
            res.status(400).json({ message: 'Date invalide.' });
            return;
          }
          request.input(field, sql.Date, date);
        } else if (rule === 0 && isId(Number(str || value))) {
          request.input(field, sql.Int, Number(str || value));
        } else if (rule !== 0 && str.length <= Math.abs(rule) && (str || rule < 0)) {
          request.input(field, sql.NVarChar(Math.abs(rule)), str || null);
        } else {
          res.status(400).json({ message: `Champ invalide : ${field}.` });
          return;
        }
      }
      const names = Object.keys(fields);
      if (req.method === 'POST') {
        await request.query(`INSERT INTO ${table} (${names.join(',')}) VALUES (${names.map(field => '@' + field).join(',')})`);
        res.status(201).json({ message: "Élément créé." });
        return;
      }
      const result = await request.input('id', sql.Int, rowId)
        .query(`UPDATE ${table} SET ${names.map(field => `${field}=@${field}`).join(',')} WHERE ${id}=@id`);
      res.sendStatus(result.rowsAffected[0] ? 204 : 404);
    }
    router.post('/' + name, save);
    router.put('/' + name + '/:id', save);
  }

  router.delete('/' + name + '/:id', async (req: AuthRequest, res) => {
    const rowId = Number(req.params.id);
    if (!isId(rowId) || (name === 'utilisateurs' && rowId === req.utilisateur!.id_utilisateur)) {
      res.status(400).json({ message: 'Suppression refusée.' });
      return;
    }
    const condition = where ? ' AND visibilite = 1' : '';
    await pool.request().input('id', sql.Int, rowId).query(`
      SET XACT_ABORT ON;
      BEGIN TRANSACTION;
      IF EXISTS (SELECT 1 FROM ${table} WITH (UPDLOCK, HOLDLOCK) WHERE ${id}=@id ${condition})
      BEGIN
      ${name === 'utilisateurs' ? `
        DELETE FROM Composer WHERE id_playlist IN (SELECT id_playlist FROM Playlist WHERE id_utilisateur=@id);
        DELETE FROM Playlist WHERE id_utilisateur=@id;
        DELETE FROM Avis WHERE id_utilisateur=@id;
        DELETE FROM Favoris_Album WHERE id_utilisateur=@id;
        DELETE FROM Favoris_Morceau WHERE id_utilisateur=@id;` : ''}
      ${name === 'playlists' ? 'DELETE FROM Composer WHERE id_playlist=@id;' : ''}
      DELETE FROM ${table} WHERE ${id}=@id ${condition};
      END;
      COMMIT;`);
    res.sendStatus(204);
  });
}

router.use((err: { number?: number }, _req: import('express').Request, res: import('express').Response, _next: import('express').NextFunction) => {
  if ([547, 2601, 2627].includes(err.number ?? 0)) {
    res.status(409).json({ message: 'Doublon, référence invalide ou élément encore utilisé.' });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Erreur dans l’administration.' });
});

export default router;
