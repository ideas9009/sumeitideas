ALTER TABLE skyspace.identities ADD COLUMN verified_invite_email text;
CREATE INDEX identities_invite_email ON skyspace.identities (account_id, verified_invite_email)
  WHERE verified_invite_email IS NOT NULL;

CREATE TABLE skyspace.cloud_files (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES skyspace.accounts ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('write','grid','deck')),
  title bytea NOT NULL,
  rev integer NOT NULL DEFAULT 1 CHECK (rev > 0),
  envelope bytea NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX cloud_files_owner ON skyspace.cloud_files(owner_id,updated_at DESC);
CREATE INDEX cloud_files_deleted ON skyspace.cloud_files(deleted_at) WHERE deleted_at IS NOT NULL;

CREATE TABLE skyspace.cloud_members (
  file_id uuid NOT NULL REFERENCES skyspace.cloud_files ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES skyspace.accounts ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('view','edit')),
  PRIMARY KEY (file_id,account_id),
  UNIQUE (file_id,email)
);
CREATE INDEX cloud_members_account ON skyspace.cloud_members(account_id,file_id);

CREATE TABLE skyspace.cloud_invitations (
  id uuid PRIMARY KEY,
  file_id uuid NOT NULL REFERENCES skyspace.cloud_files ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('view','edit')),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '14 days',
  UNIQUE (file_id,email)
);
CREATE INDEX cloud_invitations_email ON skyspace.cloud_invitations(email,expires_at);
