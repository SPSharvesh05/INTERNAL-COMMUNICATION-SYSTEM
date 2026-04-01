const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const getArchivePath = () => path.join(__dirname, '..', 'archived.sqlite');

const ensureArchiveSchema = (db) => {
  db.run(
    `CREATE TABLE IF NOT EXISTS DeletedUsers (
        id INTEGER,
        name TEXT,
        email TEXT,
        role TEXT,
        department TEXT,
        public_key TEXT,
        secret_key TEXT,
        is_active INTEGER,
        last_login TEXT,
        createdAt TEXT,
        updatedAt TEXT,
        deletedAt TEXT NOT NULL,
        deletedBy INTEGER
     )`
  );
};

const archiveUser = (user, deletedBy) =>
  new Promise((resolve, reject) => {
    const archiveDb = new sqlite3.Database(getArchivePath());
    archiveDb.serialize(() => {
      ensureArchiveSchema(archiveDb);
      const stmt = archiveDb.prepare(
        `INSERT INTO DeletedUsers (
          id, name, email, role, department, public_key, secret_key,
          is_active, last_login, createdAt, updatedAt, deletedAt, deletedBy
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      stmt.run(
        user.id || null,
        user.name || null,
        user.email || null,
        user.role || null,
        user.department || null,
        user.publicKey || null,
        user.secretKey || null,
        user.isActive ? 1 : 0,
        user.lastLogin ? new Date(user.lastLogin).toISOString() : null,
        user.createdAt ? new Date(user.createdAt).toISOString() : null,
        user.updatedAt ? new Date(user.updatedAt).toISOString() : null,
        new Date().toISOString(),
        deletedBy || null,
        (err) => {
          stmt.finalize();
          if (err) {
            archiveDb.close();
            return reject(err);
          }
          archiveDb.close((closeErr) => (closeErr ? reject(closeErr) : resolve()));
        }
      );
    });
  });

module.exports = { archiveUser, getArchivePath };
