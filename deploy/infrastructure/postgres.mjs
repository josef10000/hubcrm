// Internal worker adapter. Only pass the organization authenticated by the service.
export function postgresStore(pool, org) {
  if (typeof org !== 'string' || !/^[a-zA-Z0-9_:@%-]{1,200}$/.test(org)) throw Error('Invalid organization');
  async function scoped(operation) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('hub.org_id',$1,true)", [org]);
      const result = await operation(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  const one = (sql, params) => scoped(async client => (await client.query(sql, [org,...params])).rows[0] ?? null);
  return {
    scoped,
    enqueue(kind, dedupe, payload, at = new Date()) {
      // Conflicting key with different content is not a successful replay.
      return one(`INSERT INTO hub_jobs(org_id,kind,dedupe,payload,available_at) VALUES($1,$2,$3,$4,$5)
        ON CONFLICT(org_id,dedupe) DO UPDATE SET dedupe=excluded.dedupe
        WHERE hub_jobs.kind=excluded.kind AND hub_jobs.payload=excluded.payload
        RETURNING job_id,state`, [kind, dedupe, payload, at]);
    },
    claim(kind = null) {
      return scoped(async client => {
        await client.query(`UPDATE hub_jobs SET state='failed',lease_id=NULL,lease_end=NULL,updated_at=now()
          WHERE org_id=$1 AND ($2::text IS NULL AND kind<>'event.v1' OR kind=$2) AND state='leased' AND lease_end<=now() AND attempts>=5`, [org, kind]);
        const { rows } = await client.query(`WITH candidate AS (
          SELECT job_id FROM hub_jobs WHERE org_id=$1 AND ($2::text IS NULL AND kind<>'event.v1' OR kind=$2) AND attempts<5 AND
            ((state='waiting' AND available_at<=now()) OR (state='leased' AND lease_end<=now()))
          ORDER BY available_at,job_id LIMIT 1 FOR UPDATE SKIP LOCKED
        ) UPDATE hub_jobs SET state='leased',lease_id=gen_random_uuid(),lease_end=now()+interval '2 minutes',
          attempts=attempts+1,updated_at=now() WHERE org_id=$1 AND job_id IN (SELECT job_id FROM candidate)
          RETURNING job_id,lease_id,lease_end,kind,payload,attempts,dedupe`, [org,kind]);
        return rows[0] ?? null;
      });
    },
    renew(id, lease) {
      return one(`UPDATE hub_jobs SET lease_end=now()+interval '2 minutes',updated_at=now()
        WHERE org_id=$1 AND job_id=$2 AND lease_id=$3 AND lease_end>now() RETURNING lease_end`, [id, lease]);
    },
    finish(id, lease, result) {
      if (!['done','failed','retry'].includes(result)) throw Error('Invalid result');
      return one(`UPDATE hub_jobs SET lease_end=NULL,lease_id=NULL,updated_at=now(),
        state=CASE WHEN $4='retry' THEN CASE WHEN attempts>=5 THEN 'failed' ELSE 'waiting' END ELSE $4 END,
        available_at=now()+make_interval(secs=>5 * (1 << attempts))
        WHERE org_id=$1 AND job_id=$2 AND lease_id=$3 AND lease_end>now() RETURNING state`, [id,lease,result]);
    },
    cancel(id) {
      return one(`UPDATE hub_jobs SET lease_end=NULL,lease_id=NULL,state='cancelled',updated_at=now()
        WHERE org_id=$1 AND job_id=$2 AND state IN ('waiting','leased') RETURNING state`, [id]);
    },
    async cache(key, value, seconds) {
      if (!Number.isSafeInteger(seconds) || seconds<1 || seconds>86400) throw Error('Invalid TTL');
      return scoped(async client => {
        await client.query('DELETE FROM hub_cache WHERE org_id=$1 AND expires_at<=now()', [org]);
        await client.query(`INSERT INTO hub_cache(org_id,key,value,expires_at)
          VALUES($1,$2,$3,now()+make_interval(secs=>$4))
          ON CONFLICT(org_id,key) DO UPDATE SET value=excluded.value,expires_at=excluded.expires_at`,
          [org,key,JSON.stringify(value),seconds]);
      });
    },
    cached(key) {
      return one('SELECT value FROM hub_cache WHERE org_id=$1 AND key=$2 AND expires_at>now()', [key]);
    },
  };
}
