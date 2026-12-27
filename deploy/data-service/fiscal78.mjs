import { createHash } from 'node:crypto';
// Scope is supplied exclusively by the existing trusted service after authorization.
export async function receiveFiscal78(pool, scope, event) {
  const { org, company } = scope;
  const { eventId, source, reference, competence, occurredAt, cents, currency, version } = event;
  if (
    scope.authorized !== true ||
    event.company !== company ||
    event.org !== org ||
    !org ||
    !company ||
    version !== 1 ||
    ![source, eventId, reference].every((x) => typeof x === 'string' && /^[A-Za-z0-9_.:-]{1,180}$/.test(x)) ||
    !Number.isSafeInteger(cents) ||
    currency !== 'BRL' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(competence) ||
    !Number.isFinite(Date.parse(occurredAt))
  )
    throw Error('Invalid event');
  const values = [org, company, eventId, source, reference, competence, occurredAt, cents, currency, version];
  const hash = createHash('sha256').update(JSON.stringify(values)).digest('hex');
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('hub.org_id',$1,true),set_config('hub.company',$2,true)", [
      org,
      company,
    ]);
    const result = await client.query(
      'insert into fiscal78.inbox(org_id,company,event_id,source,reference_id,competence,occurred_at,amount_cents,currency,schema_version,fingerprint) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict do nothing',
      [...values, hash],
    );
    if (!result.rowCount) {
      const existing = await client.query(
        'select fingerprint from fiscal78.inbox where org_id=$1 and company=$2 and event_id=$3 and source=$4',
        values.slice(0, 4),
      );
      if (existing.rows[0]?.fingerprint !== hash) throw Error('Conflict');
    }
    await client.query('commit');
    return result.rowCount ? 'review' : 'replay';
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
