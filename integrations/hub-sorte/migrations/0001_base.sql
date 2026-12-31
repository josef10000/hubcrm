CREATE TABLE lotteries(id TEXT PRIMARY KEY, label TEXT NOT NULL, rules TEXT NOT NULL CHECK(json_valid(rules)));
INSERT INTO lotteries VALUES
 ('mega-sena','Mega-Sena','{"pool":60,"size":6,"max":20,"minimumHits":4}'),
 ('lotofacil','Lotofácil','{"pool":25,"size":15,"max":20,"minimumHits":11}'),
 ('quina','Quina','{"pool":80,"size":5,"max":15,"minimumHits":2}');
CREATE TABLE data_sources(id TEXT PRIMARY KEY, url TEXT NOT NULL);
INSERT INTO data_sources VALUES ('caixa','https://loterias.caixa.gov.br/');
CREATE TABLE draws(
 lottery_id TEXT NOT NULL REFERENCES lotteries, contest_number INTEGER NOT NULL CHECK(contest_number>0),
 drawn_on TEXT NOT NULL, version INTEGER NOT NULL, digest TEXT NOT NULL, updated_at TEXT NOT NULL,
 body TEXT NOT NULL CHECK(json_valid(body)),PRIMARY KEY(lottery_id,contest_number));
CREATE INDEX by_date ON draws(lottery_id,drawn_on);
CREATE TABLE draw_versions(
 lottery_id TEXT NOT NULL REFERENCES lotteries,contest_number INTEGER NOT NULL,version INTEGER NOT NULL CHECK(version>0),
 digest TEXT NOT NULL, raw_hash TEXT NOT NULL, source TEXT REFERENCES data_sources, captured_at TEXT NOT NULL,
 body TEXT NOT NULL CHECK(json_valid(body)),PRIMARY KEY(lottery_id,contest_number,version));
CREATE TABLE draw_numbers(lottery_id TEXT,contest_number INTEGER,extraction INTEGER,number INTEGER,
 PRIMARY KEY(lottery_id,contest_number,extraction,number),FOREIGN KEY(lottery_id,contest_number) REFERENCES draws);
CREATE INDEX by_number ON draw_numbers(lottery_id,number,contest_number);
CREATE TABLE prize_tiers(lottery_id TEXT,contest_number INTEGER, tier INTEGER,winners INTEGER,cents INTEGER,
 PRIMARY KEY(lottery_id,contest_number,tier),FOREIGN KEY(lottery_id,contest_number) REFERENCES draws);
CREATE TABLE winner_locations(lottery_id TEXT,contest_number INTEGER,city TEXT,state TEXT,winners INTEGER,
 FOREIGN KEY(lottery_id,contest_number) REFERENCES draws);
CREATE INDEX by_location_draw ON winner_locations(lottery_id,contest_number);
CREATE TABLE statistics(lottery_id TEXT,number INTEGER,frequency INTEGER NOT NULL CHECK(frequency>=0),updated_at TEXT,PRIMARY KEY(lottery_id,number));
CREATE TABLE draw_calendar(lottery_id TEXT, contest_number INTEGER,expected_on TEXT, PRIMARY KEY(lottery_id,contest_number));
CREATE TABLE articles(slug TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,published_at TEXT);
CREATE TABLE sync_logs(id INTEGER PRIMARY KEY,lottery_id TEXT NOT NULL,at TEXT NOT NULL,outcome TEXT NOT NULL,ms INTEGER,raw_hash TEXT);
CREATE INDEX latest_sync ON sync_logs(lottery_id,id DESC);
CREATE TABLE outbox_events(id TEXT PRIMARY KEY,type TEXT NOT NULL,lottery_id TEXT NOT NULL,contest_number INTEGER,version INTEGER,created_at TEXT,target TEXT NOT NULL,attempts INTEGER DEFAULT 0,due INTEGER DEFAULT 0,sent_at TEXT);
CREATE INDEX pending ON outbox_events(target,due) WHERE sent_at IS NULL;
