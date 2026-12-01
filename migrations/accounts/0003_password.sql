-- Nickname + password accounts. user.email holds a "pw:<userId>" placeholder for these accounts.
CREATE TABLE password_credential(
 userId TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 hash TEXT NOT NULL,
 updatedAt INTEGER NOT NULL
);
