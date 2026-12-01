-- NewPlay game accounts (email code login) + leaderboards + game points.
-- Based on the handoff schema (rank / stack / coin tables kept verbatim) with
-- password columns replaced by email login, and the missing snake rank tables added.
PRAGMA foreign_keys=ON;

CREATE TABLE user(
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 nicknameKey TEXT NOT NULL UNIQUE,
 email TEXT NOT NULL UNIQUE,
 createdAt INTEGER NOT NULL,
 adultConfirmedAt INTEGER NOT NULL,
 acceptedPolicyVersion TEXT NOT NULL
);
CREATE TABLE account(id TEXT PRIMARY KEY NOT NULL,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,providerId TEXT NOT NULL,accountId TEXT NOT NULL,UNIQUE(providerId,accountId));
CREATE TABLE session(id TEXT PRIMARY KEY NOT NULL,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,tokenHash TEXT NOT NULL UNIQUE,createdAt INTEGER NOT NULL,expiresAt INTEGER NOT NULL);
CREATE INDEX session_user_idx ON session(userId);
CREATE TABLE public_profile(userId TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,nickname TEXT NOT NULL,avatarId TEXT NOT NULL,updatedAt INTEGER NOT NULL);
-- Kept because the deletion verifier checks it; email sign-up does not use it.
CREATE TABLE local_registration_intent(id TEXT PRIMARY KEY NOT NULL,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,nicknameKey TEXT NOT NULL,createdAt INTEGER NOT NULL);

-- One-time email codes. Only an HMAC of (email, code) is stored.
CREATE TABLE email_code(
 id TEXT PRIMARY KEY NOT NULL,
 emailHash TEXT NOT NULL,
 codeHash TEXT NOT NULL,
 purpose TEXT NOT NULL CHECK(purpose IN ('login','delete')),
 attempts INTEGER NOT NULL DEFAULT 0,
 createdAt INTEGER NOT NULL,
 expiresAt INTEGER NOT NULL,
 consumedAt INTEGER
);
CREATE INDEX email_code_lookup ON email_code(emailHash,purpose,createdAt DESC);
-- Verified email that still needs a nickname before the account is created.
CREATE TABLE email_signup(
 tokenHash TEXT PRIMARY KEY NOT NULL,
 email TEXT NOT NULL,
 createdAt INTEGER NOT NULL,
 expiresAt INTEGER NOT NULL
);

CREATE TABLE rank_run(runId TEXT PRIMARY KEY,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),userId TEXT REFERENCES user(id) ON DELETE CASCADE,seed INTEGER NOT NULL,flags TEXT NOT NULL DEFAULT '{}',keyHash TEXT NOT NULL,createdAt INTEGER NOT NULL,expiresAt INTEGER NOT NULL,transcriptHash TEXT,score INTEGER,finalizedAt INTEGER);
CREATE TABLE rank_result(resultOrder INTEGER PRIMARY KEY AUTOINCREMENT,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),runId TEXT NOT NULL UNIQUE REFERENCES rank_run(runId) ON DELETE CASCADE,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,score INTEGER NOT NULL CHECK(score>=0),transcriptHash TEXT NOT NULL,bestCombo INTEGER CHECK(bestCombo IS NULL OR (gameId='jump' AND typeof(bestCombo)='integer' AND bestCombo BETWEEN 0 AND 100000)));
CREATE TABLE rank_best(userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),score INTEGER NOT NULL CHECK(score>=0),resultOrder INTEGER NOT NULL REFERENCES rank_result(resultOrder) ON DELETE CASCADE,PRIMARY KEY(userId,gameId));
CREATE INDEX rank_best_order ON rank_best(gameId,score DESC,resultOrder ASC);
CREATE INDEX rank_jump_best_combo ON rank_result(userId,bestCombo DESC) WHERE gameId='jump' AND bestCombo IS NOT NULL;
CREATE TABLE rate_limit(id TEXT NOT NULL,window INTEGER NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(id,window));
CREATE TABLE rank_progress(
 runId TEXT PRIMARY KEY REFERENCES rank_run(runId) ON DELETE CASCADE,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 score INTEGER NOT NULL, previousBest INTEGER, previousRank INTEGER,
 previousBestAt INTEGER, recordedAt INTEGER NOT NULL, newRank INTEGER,
 uniqueScore INTEGER, completedAt INTEGER
);

CREATE TABLE stack_run(
 runId TEXT PRIMARY KEY NOT NULL,
 userId TEXT REFERENCES user(id) ON DELETE CASCADE,
 sessionId TEXT,
 guestHash TEXT,
 keyHash TEXT NOT NULL,
 ruleVersion INTEGER NOT NULL CHECK(ruleVersion=1),
 createdAt INTEGER NOT NULL,
 expiresAt INTEGER NOT NULL,
 transcriptHash TEXT,
 score INTEGER CHECK(score BETWEEN 0 AND 1024),
 finalizedAt INTEGER,
 CHECK((userId IS NULL AND sessionId IS NULL AND guestHash IS NOT NULL) OR
       (userId IS NOT NULL AND sessionId IS NOT NULL AND guestHash IS NULL)),
 CHECK((transcriptHash IS NULL AND finalizedAt IS NULL AND score IS NULL) OR
       (transcriptHash IS NOT NULL AND finalizedAt IS NOT NULL AND score IS NOT NULL AND userId IS NOT NULL))
);
CREATE INDEX stack_run_expiry ON stack_run(expiresAt) WHERE finalizedAt IS NULL;
CREATE INDEX stack_run_user ON stack_run(userId);
CREATE TABLE stack_result(
 resultOrder INTEGER PRIMARY KEY AUTOINCREMENT,
 runId TEXT NOT NULL UNIQUE REFERENCES stack_run(runId) ON DELETE CASCADE,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 1024),
 previousBest INTEGER,
 previousRank INTEGER,
 newRank INTEGER,
 improved INTEGER NOT NULL CHECK(improved IN (0,1)),
 progressReady INTEGER NOT NULL DEFAULT 0 CHECK(progressReady IN (0,1))
);
CREATE INDEX stack_result_user ON stack_result(userId);
CREATE TABLE stack_best(
 userId TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 1024),
 resultOrder INTEGER NOT NULL REFERENCES stack_result(resultOrder) ON DELETE CASCADE
);
CREATE INDEX stack_best_order ON stack_best(score DESC,resultOrder ASC);

CREATE TABLE game_coin_event(
 eventId TEXT PRIMARY KEY NOT NULL,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 runId TEXT REFERENCES rank_run(runId) ON DELETE CASCADE,
 platformId INTEGER,
 kind TEXT NOT NULL CHECK(kind IN ('registration','pickup','stack_milestone')),
 amount INTEGER NOT NULL CHECK(amount>0 AND amount<=12),
 createdAt INTEGER NOT NULL,
 stackRunId TEXT REFERENCES stack_run(runId) ON DELETE SET NULL,
 UNIQUE(runId,platformId),
 CHECK((kind<>'stack_milestone' AND stackRunId IS NULL) OR
       (kind='stack_milestone' AND runId IS NULL AND platformId IS NOT NULL AND
          ((platformId=10 AND amount=1) OR (platformId=20 AND amount=2) OR (platformId=35 AND amount=3) OR (platformId=50 AND amount=4))))
);
CREATE INDEX game_coin_event_user ON game_coin_event(userId);
CREATE INDEX game_coin_event_stack_run ON game_coin_event(stackRunId) WHERE stackRunId IS NOT NULL;
CREATE UNIQUE INDEX game_coin_stack_per_run ON game_coin_event(stackRunId,platformId)
 WHERE kind='stack_milestone' AND stackRunId IS NOT NULL;
CREATE TABLE game_coin_run(runId TEXT PRIMARY KEY NOT NULL REFERENCES rank_run(runId) ON DELETE CASCADE,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,version INTEGER NOT NULL CHECK(version=1));

-- Snake rank tables: absent from the handoff DDL, reconstructed from the queries in snake/service.ts and authority.ts.
CREATE TABLE snake_run(
 runId TEXT PRIMARY KEY NOT NULL,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 sessionId TEXT NOT NULL,
 keyHash TEXT NOT NULL,
 createdAt INTEGER NOT NULL,
 expiresAt INTEGER NOT NULL,
 score INTEGER CHECK(score IS NULL OR score>=0),
 finalizedAt INTEGER
);
CREATE INDEX snake_run_expiry ON snake_run(expiresAt);
CREATE INDEX snake_run_user ON snake_run(userId,sessionId);
CREATE TABLE snake_result(
 resultOrder INTEGER PRIMARY KEY AUTOINCREMENT,
 runId TEXT NOT NULL UNIQUE REFERENCES snake_run(runId) ON DELETE CASCADE,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 score INTEGER NOT NULL CHECK(score>=0),
 improved INTEGER NOT NULL CHECK(improved IN (0,1))
);
CREATE INDEX snake_result_user ON snake_result(userId);
CREATE TABLE snake_best(
 userId TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 score INTEGER NOT NULL CHECK(score>0),
 resultOrder INTEGER NOT NULL REFERENCES snake_result(resultOrder) ON DELETE CASCADE
);
CREATE INDEX snake_best_order ON snake_best(score DESC,resultOrder ASC);

-- Snake authority (from authority-migration.sql + deferred-deadline-migration.sql).
CREATE TABLE snake_authority_run(
 runId TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 sessionId TEXT NOT NULL,keyHash TEXT NOT NULL,engineVersion TEXT NOT NULL,
 seed INTEGER NOT NULL,stateJSON TEXT NOT NULL,tick INTEGER NOT NULL DEFAULT 0,
 revision INTEGER NOT NULL DEFAULT 0,pendingAck TEXT,benefitActive INTEGER NOT NULL DEFAULT 0 CHECK(benefitActive IN(0,1)),status TEXT NOT NULL CHECK(status IN('active','closed')),
 closeId TEXT,createdAt INTEGER NOT NULL,expiresAt INTEGER NOT NULL,
 submissionDeadline INTEGER CHECK(submissionDeadline IS NULL OR (typeof(submissionDeadline)='integer' AND submissionDeadline>0))
);
CREATE UNIQUE INDEX snake_authority_active_session ON snake_authority_run(sessionId) WHERE status='active';
CREATE INDEX snake_authority_user ON snake_authority_run(userId,sessionId);
CREATE INDEX snake_authority_owed ON snake_authority_run(userId,createdAt) WHERE status='active' AND benefitActive=1;
CREATE TABLE snake_coin_hold(
 activationId TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 runId TEXT NOT NULL,sessionId TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount=2),
 status TEXT NOT NULL CHECK(status IN('held','committed','canceled')),createdAt INTEGER NOT NULL,expiresAt INTEGER NOT NULL
);
CREATE INDEX snake_coin_hold_user ON snake_coin_hold(userId,status);
CREATE TABLE snake_coin_credit(
 eventId TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 runId TEXT NOT NULL,pickupId TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount=1),createdAt INTEGER NOT NULL,
 UNIQUE(runId,pickupId)
);
CREATE INDEX snake_coin_credit_user ON snake_coin_credit(userId);
CREATE TABLE snake_authority_op(
 opId TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 runId TEXT NOT NULL,sessionId TEXT NOT NULL,requestHash TEXT NOT NULL,revision INTEGER NOT NULL,
 paidJSON TEXT NOT NULL,creditedJSON TEXT NOT NULL,createdAt INTEGER NOT NULL
);
CREATE INDEX snake_authority_op_run ON snake_authority_op(runId,revision);
CREATE TABLE snake_wallet_revision(userId TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,version INTEGER NOT NULL);
CREATE TRIGGER snake_hold_insert_revision AFTER INSERT ON snake_coin_hold BEGIN
 INSERT INTO snake_wallet_revision VALUES(NEW.userId,1) ON CONFLICT(userId) DO UPDATE SET version=version+1;
END;
CREATE TRIGGER snake_hold_update_revision AFTER UPDATE OF status ON snake_coin_hold WHEN OLD.status<>NEW.status BEGIN
 INSERT INTO snake_wallet_revision VALUES(NEW.userId,1) ON CONFLICT(userId) DO UPDATE SET version=version+1;
END;
CREATE TRIGGER snake_credit_insert_revision AFTER INSERT ON snake_coin_credit BEGIN
 INSERT INTO snake_wallet_revision VALUES(NEW.userId,1) ON CONFLICT(userId) DO UPDATE SET version=version+1;
END;
-- Kept empty (paid escape disabled) because balance queries reference it.
CREATE TABLE snake_coin_debit(
 debitOrder INTEGER PRIMARY KEY AUTOINCREMENT,
 activationId TEXT NOT NULL UNIQUE,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 runId TEXT NOT NULL,
 sessionId TEXT NOT NULL,
 keyHash TEXT NOT NULL CHECK(length(keyHash)=64),
 amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount=2),
 durationMs INTEGER NOT NULL CHECK(durationMs=900),
 createdAt INTEGER NOT NULL
);
CREATE INDEX snake_coin_debit_user ON snake_coin_debit(userId,debitOrder);

-- Genesis node launch reminders (interest only, no purchase).
CREATE TABLE node_reminder(userId TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,createdAt INTEGER NOT NULL);
