const fs = require('fs');
const path = require('path');

const buildSafeTimestamp = () => {
  const iso = new Date().toISOString();
  return iso.replace(/[:.]/g, '-');
};

const backupSqliteDb = (dbPath) => {
  if (!dbPath || !fs.existsSync(dbPath)) {
    return null;
  }

  const backupsDir = path.join(__dirname, '..', 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const fileName = `database.sqlite.${buildSafeTimestamp()}.bak`;
  const destPath = path.join(backupsDir, fileName);
  fs.copyFileSync(dbPath, destPath);
  return destPath;
};

module.exports = { backupSqliteDb };
