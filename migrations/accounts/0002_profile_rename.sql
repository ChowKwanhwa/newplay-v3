-- Players can change nickname (once per day) and pick a Plai avatar from the account page.
ALTER TABLE public_profile ADD COLUMN nicknameChangedAt INTEGER;
