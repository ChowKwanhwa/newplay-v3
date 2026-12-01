-- Independent deletion tombstones. Lives in its own D1 database so that restoring
-- the accounts database from a backup can never bring a deleted player back.
CREATE TABLE deletion_record(userId TEXT PRIMARY KEY NOT NULL,requestedAt INTEGER NOT NULL,version INTEGER NOT NULL CHECK(version=1));
