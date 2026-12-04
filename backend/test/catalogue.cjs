const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const sql = require('mssql');
require('dotenv').config({ quiet: true });

test('parcours catalogue, compte, favoris, avis, playlist et administration', async () => {
  const name = 'MELO_test_' + crypto.randomUUID().replaceAll('-', '');
  process.env.DB_NAME = name;
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  const { pool } = require('../dist/config/database');
  const master = new sql.ConnectionPool({ ...pool.config, database: 'master' });
  let created = false;
  let server;
  try {
    await master.connect();
    await master.request().query('CREATE DATABASE [' + name + ']');
    created = true;
    await pool.connect();
    const schema = fs.readFileSync('../database/schema.sql', 'utf8').split(/^GO\s*$/im);
    for (const batch of schema.slice(1).filter(part => part.trim())) await pool.request().batch(batch);
    const seed = fs.readFileSync('../database/seed.sql', 'utf8').split(/^GO\s*$/im);
    for (const batch of seed.slice(1).filter(part => part.trim())) await pool.request().batch(batch);
    function importSnapshot() {
      const output = execFileSync(process.execPath, ['dist/import-catalogue.js'], { encoding: 'utf8' });
      return JSON.parse(output.trim().split('\n').at(-1));
    }
    const first = importSnapshot();
    assert.ok(first.artistes_total >= 50 && first.albums_total >= 150 && first.morceaux_total >= 1500);
    const { app } = require('../dist/server');
    server = await new Promise(resolve => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    async function api(path, status, token, method = 'GET', body) {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = 'Bearer ' + token;
      const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path,
        { method, headers, body: JSON.stringify(body) });
      assert.equal(response.status, status, method + ' ' + path);
      return response.json();
    }
    const albums = await api('albums', 200);
    const ipseite = albums.filter(row => row.nom_artiste === 'Damso' && row.titre_album === 'Ipséité');
    assert.equal(ipseite.length, 1);
    const legacy = await api('albums/' + ipseite[0].id_album, 200);
    assert.ok(legacy.morceaux.some(row => row.titre_morceau === 'Mosaïque solitaire'));
    const destin = albums.find(row => row.nom_artiste === 'Ninho' && row.titre_album === 'Destin');
    assert.ok(destin, 'Destin figure au catalogue');
    const album = await api('albums/' + destin.id_album, 200);
    assert.ok(album.morceaux.some(row => row.titre_morceau === "La vie qu'on mène"));
    const track = album.morceaux[0].id_morceau;
    assert.ok((await api('artistes/' + album.id_artiste, 200)).albums.length);
    await api('admin/stats', 401);
    const account = { pseudo: 'MembreTest', email: 'membre@example.invalid', mot_de_passe: crypto.randomUUID() };
    await api('auth/register', 201, null, 'POST', account);
    const login = () => api('auth/login', 200, null, 'POST', account);
    const { token, utilisateur } = await login();
    await api('auth/profile', 200, token);
    await api('admin/stats', 403, token);
    await api('favoris/albums/' + album.id_album, 201, token, 'POST');
    await api('avis/album/' + album.id_album, 201, token, 'POST', { note: 4, commentaire: 'Test' });
    const playlist = await api('playlists', 201, token, 'POST', { nom_playlist: 'Ma sélection', visibilite: false });
    const route = 'playlists/' + playlist.id_playlist;
    await api(route + '/morceaux/' + track, 201, token, 'POST');
    await api(route, 404);
    const second = importSnapshot();
    assert.deepEqual([second.artistes_ajoutes, second.albums_ajoutes, second.morceaux_ajoutes], [0, 0, 0]);
    assert.equal((await api(route, 200, token)).morceaux[0].id_morceau, track);
    assert.equal((await api('avis/mes-avis', 200, token)).length, 1);
    assert.equal((await api('favoris/albums', 200, token)).length, 1);
    await pool.request().input('id', sql.Int, utilisateur.id_utilisateur)
      .query("UPDATE Utilisateur SET role='ROLE_ADMIN' WHERE id_utilisateur=@id");
    assert.equal((await api('admin/stats', 200, (await login()).token)).albums, albums.length);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await pool.close();
    if (created) await master.request().query('DROP DATABASE [' + name + ']');
    await master.close();
  }
});
