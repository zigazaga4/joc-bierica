import { DbConnection } from '../module_bindings';
import { Identity } from 'spacetimedb';

const SERVER_URI = 'wss://maincloud.spacetimedb.com';
const DB_NAME = 'amen-or-no-men';
const TOKEN_KEY = 'stdb_token';

let _conn: DbConnection | null = null;

export function getConnection(): DbConnection {
  if (!_conn) {
    throw new Error('Connection not initialized. Call initConnection() first.');
  }
  return _conn;
}

export function initConnection(
  onConnected: (identity: Identity, token: string) => void,
  onError: (err: Error) => void
): DbConnection {
  const savedToken = localStorage.getItem(TOKEN_KEY) ?? undefined;

  _conn = DbConnection.builder()
    .withUri(SERVER_URI)
    .withDatabaseName(DB_NAME)
    .withToken(savedToken)
    .onConnect((_conn, identity, token) => {
      localStorage.setItem(TOKEN_KEY, token);
      onConnected(identity, token);
    })
    .onConnectError((_ctx, err) => {
      onError(err);
    })
    .build();

  return _conn;
}

export function disconnectAndReset() {
  if (_conn) {
    _conn.disconnect();
    _conn = null;
  }
}
