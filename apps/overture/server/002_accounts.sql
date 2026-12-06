CREATE TABLE skyspace.accounts (
  id uuid PRIMARY KEY
);

CREATE TABLE skyspace.identities (
  provider text NOT NULL CHECK (provider IN ('google', 'microsoft')),
  subject text NOT NULL,
  account_id uuid NOT NULL REFERENCES skyspace.accounts ON DELETE CASCADE,
  email text,
  display_name text,
  PRIMARY KEY (provider, subject),
  UNIQUE (account_id, provider, subject)
);

CREATE TABLE skyspace.sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL,
  provider text NOT NULL,
  subject text NOT NULL,
  expires_at timestamptz NOT NULL,
  FOREIGN KEY (account_id, provider, subject)
    REFERENCES skyspace.identities (account_id, provider, subject) ON DELETE CASCADE
);
CREATE INDEX sessions_account ON skyspace.sessions (account_id);
CREATE INDEX sessions_expiry ON skyspace.sessions (expires_at);

CREATE TABLE skyspace.oauth_flows (
  state_hash text PRIMARY KEY,
  browser_hash text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('google', 'microsoft')),
  verifier text NOT NULL,
  nonce text NOT NULL,
  link_session text REFERENCES skyspace.sessions ON DELETE CASCADE,
  return_path text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX oauth_flows_expiry ON skyspace.oauth_flows (expires_at);
