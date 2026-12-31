-- One insertion is the entire transaction. Concurrent writers race on version.
CREATE TRIGGER publish AFTER INSERT ON draw_versions BEGIN
 SELECT CASE WHEN NEW.version<>coalesce((SELECT version+1 FROM draws WHERE lottery_id=NEW.lottery_id AND contest_number=NEW.contest_number),1)
 THEN RAISE(ABORT,'version conflict') END;
 INSERT INTO draws VALUES(NEW.lottery_id,NEW.contest_number,json_extract(NEW.body,'$.date'),NEW.version,NEW.digest,NEW.captured_at,NEW.body)
 ON CONFLICT(lottery_id,contest_number) DO UPDATE SET drawn_on=excluded.drawn_on,version=excluded.version,digest=excluded.digest,updated_at=excluded.updated_at,body=excluded.body;
 UPDATE statistics SET frequency=frequency-1,updated_at=NEW.captured_at WHERE lottery_id=NEW.lottery_id AND number IN
 (SELECT number FROM draw_numbers WHERE lottery_id=NEW.lottery_id AND contest_number=NEW.contest_number);
 DELETE FROM draw_numbers WHERE lottery_id=NEW.lottery_id AND contest_number=NEW.contest_number;
 DELETE FROM prize_tiers WHERE lottery_id=NEW.lottery_id AND contest_number=NEW.contest_number;
 DELETE FROM winner_locations WHERE lottery_id=NEW.lottery_id AND contest_number=NEW.contest_number;
 INSERT INTO draw_numbers SELECT NEW.lottery_id,NEW.contest_number,1,value FROM json_each(NEW.body,'$.numbers');
 INSERT INTO statistics SELECT NEW.lottery_id,value,1,NEW.captured_at FROM json_each(NEW.body,'$.numbers') WHERE true
 ON CONFLICT(lottery_id,number) DO UPDATE SET frequency=frequency+1,updated_at=excluded.updated_at;
 INSERT INTO prize_tiers SELECT NEW.lottery_id,NEW.contest_number,value->>'$.tier',value->>'$.winners',value->>'$.cents' FROM json_each(NEW.body,'$.tiers');
 INSERT INTO winner_locations SELECT NEW.lottery_id,NEW.contest_number,value->>'$.city',value->>'$.state',value->>'$.winners' FROM json_each(NEW.body,'$.locations');
 DELETE FROM draw_calendar WHERE lottery_id=NEW.lottery_id AND contest_number<=NEW.contest_number+1;
 INSERT INTO draw_calendar SELECT NEW.lottery_id,NEW.contest_number+1,json_extract(NEW.body,'$.nextDate')
 WHERE json_extract(NEW.body,'$.nextDate') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM draws WHERE lottery_id=NEW.lottery_id AND contest_number>NEW.contest_number);
 INSERT INTO outbox_events(id,type,lottery_id,contest_number,version,created_at,target)
 SELECT NEW.lottery_id||':'||NEW.contest_number||':'||NEW.version||':'||value,
 CASE WHEN NEW.version=1 THEN 'lottery.draw.published' ELSE 'lottery.draw.corrected' END,
 NEW.lottery_id,NEW.contest_number,NEW.version,NEW.captured_at,value FROM json_each('["hub","web"]');
END;
