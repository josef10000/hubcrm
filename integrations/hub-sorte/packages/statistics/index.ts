import { query } from "../database/index";
import type { Game } from "../lottery-engine/index";
export async function frequencies(db: D1Database, k: Game) {
  const stats = await query(
    db,
    "SELECT number,frequency FROM statistics WHERE lottery_id=? AND frequency>0 ORDER BY frequency DESC,number",
    k,
  ).all();
  const summary = await query(
    db,
    "SELECT count(*) total,min(drawn_on) first,max(drawn_on) last FROM draws WHERE lottery_id=?",
    k,
  ).first();
  return { ...summary, frequencies: stats.results };
}
