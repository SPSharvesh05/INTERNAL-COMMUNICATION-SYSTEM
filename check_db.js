const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const storageEnv = process.env.DB_STORAGE || 'database.sqlite';
const dbPath = path.isAbsolute(storageEnv)
    ? storageEnv
    : path.join(__dirname, storageEnv);

const db = new sqlite3.Database(dbPath);
console.log('Using DB file:', dbPath);

db.all('SELECT name FROM sqlite_master WHERE type="table"', [], (err, tables) => {
    if (err) {
        console.log('Error:', err);
    } else {
        console.log('Tables found:', tables.map(t => t.name));

        if (tables.length > 0) {
            db.all('SELECT * FROM Users LIMIT 5', [], (err, rows) => {
                if (err) {
                    console.log('Error getting users:', err);
                } else {
                    console.log('Sample user data:', rows);
                }
                db.close();
            });
        } else {
            console.log('No tables found in database');
            db.close();
        }
    }
});
