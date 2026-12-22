import { stat } from 'node:fs/promises';

// Only mount the empty marker directory, never the backups themselves.
export async function backupHealth(now = Date.now(), inspect = stat) {
  try {
    const marker = await inspect('/run/hub-backup/verified');
    const age = now - marker.mtimeMs;
    if (!marker.isFile() || marker.size !== 0 || !(age >= 0 && age < 26 * 3600000))
      return {status:'error', note:'Sem verificação válida nas últimas 26 horas.'};
    return {status:'ready', note:'Arquivo de backup com índice e checksum verificados nas últimas 26 horas. Restauração separada.'};
  } catch (error) {
    return error.code === 'ENOENT' ? {status:'unknown', note:'Ainda sem registro de backup.'}
      : {status:'error', note:'Não foi possível consultar o registro de backup.'};
  }
}
