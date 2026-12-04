import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sql from 'mssql';
import { pool } from './config/database';

async function run() {
  const artists = new Map<string, { id: string }>();
  for (const file of ['musicbrainz.json', 'rap-fr.json']) {
    const rows = JSON.parse(readFileSync(resolve(__dirname, '../../database', file), 'utf8'));
    for (const artist of rows) artists.set(artist.id, artist);
  }
  const snapshot = JSON.stringify([...artists.values()]);
  const genres = readFileSync(resolve(__dirname, '../../database/genres.json'), 'utf8');
  const details = readFileSync(resolve(__dirname, '../../database/artists.json'), 'utf8');
  const batches = readFileSync(resolve(__dirname, '../../database/import.sql'), 'utf8').split(/^GO\s*$/im);
  await pool.connect();
  const tx = pool.transaction();
  await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
  try {
    let report;
    for (const batch of batches.filter(batch => batch.trim())) {
      const result = await tx.request().input('snapshot', sql.NVarChar(sql.MAX), snapshot)
        .input('genres', sql.NVarChar(sql.MAX), genres)
        .input('details', sql.NVarChar(sql.MAX), details).query(batch);
      if (result.recordset?.length) report = result.recordset[0];
    }
    await tx.commit();
    console.log(JSON.stringify(report));
  } catch (error) {
    await tx.rollback().catch(() => undefined);
    throw error;
  }
}
run().catch(error => {
  console.error('Import interrompu.', error.number ?? error.code ?? error.name);
  process.exitCode = 1;
}).finally(() => pool.close());
