const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dotenv = require('dotenv');
const { backupSqliteDb } = require('./utils/backupDb');
const { archiveUser } = require('./utils/archiveDb');

dotenv.config({ path: path.join(__dirname, '.env') });

const storageEnv = process.env.DB_STORAGE || 'database.sqlite';
const dbPath = path.isAbsolute(storageEnv)
  ? storageEnv
  : path.join(__dirname, storageEnv);

const db = new sqlite3.Database(dbPath);
console.log('Using DB file:', dbPath);

const run = async () => {
  const backupPath = backupSqliteDb(dbPath);
  if (backupPath) {
    console.log(`SQLite backup created at ${backupPath}`);
  }

  db.all('SELECT * FROM Users', async (err, rows) => {
    if (err) {
      console.error('Error reading users for archive:', err.message);
      db.close();
      return;
    }

    for (const row of rows) {
      const archived = {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        department: row.department,
        publicKey: row.public_key,
        secretKey: row.secret_key,
        isActive: row.is_active ? true : false,
        lastLogin: row.last_login,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
      };
      try {
        await archiveUser(archived, null);
      } catch (archiveErr) {
        console.error('Failed to archive user:', archiveErr.message);
      }
    }

    db.serialize(() => {
      db.run('PRAGMA foreign_keys = OFF');
      db.run('BEGIN TRANSACTION');
      db.run('DELETE FROM Messages');
      db.run('DELETE FROM Channels');
      db.run('DELETE FROM Users');
      db.run('DELETE FROM sqlite_sequence');
      db.run('COMMIT');
    });

    db.close((closeErr) => {
      if (closeErr) {
        console.error('Error closing DB:', closeErr.message);
      } else {
        console.log('Database cleared: Users, Messages, Channels.');
      }
    });
  });
};

run();
