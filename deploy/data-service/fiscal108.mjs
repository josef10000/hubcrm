// pool is a restricted non-owner role without BYPASSRLS. Commit claims before network I/O.
export function submissionStore108(pool, { org, company, environment }) {
  async function scoped(sql, values) {
    const db = await pool.connect();
    try {
      await db.query('begin');
      await db.query(
        "select set_config('hub.org_id',$1,true),set_config('hub.company',$2,true),set_config('hub.fiscal_environment',$3,true)",
        [org, company, environment],
      );
      const result = await db.query(sql, values);
      await db.query('commit');
      return result.rows[0];
    } catch (e) {
      await db.query('rollback');
      throw e;
    } finally {
      db.release();
    }
  }
  return {
    async read(id) {
      const row = await scoped('select receipt from fiscal78.submissions where id=$1', [id]);
      return row?.receipt
        ? { id, state: 'accepted', receipt: row.receipt }
        : row
          ? { id, state: 'pending' }
          : null;
    },
    async claim(id, scope) {
      if (scope.org !== org || scope.company !== company || scope.environment !== environment)
        throw Error('Escopo divergente');
      return Boolean(
        await scoped(
          'insert into fiscal78.submissions(id,org_id,company,environment,scope) values($1,$2,$3,$4,$5) on conflict do nothing returning id',
          [id, org, company, environment, scope],
        ),
      );
    },
    async accept(id, { receipt }) {
      if (typeof receipt !== 'string' || !receipt.trim()) throw Error('Recibo ausente');
      const row = await scoped(
        'update fiscal78.submissions set receipt=$2,accepted_at=now() where id=$1 and receipt is null returning receipt',
        [id, receipt],
      );
      if (!row) throw Error('Reconsultar protocolo');
      return { id, state: 'accepted', receipt: row.receipt };
    },
  };
}
