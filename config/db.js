const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const resolveStoragePath = (storage) => {
    if (!storage) return null;
    return path.isAbsolute(storage)
        ? storage
        : path.join(__dirname, '..', storage);
};

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '1234',
    database: process.env.DB_NAME || 'orgconnect',
    dialect: process.env.DB_DIALECT || 'sqlite', // Default to SQLite for backward compatibility
    storage: resolveStoragePath(process.env.DB_STORAGE || 'database.sqlite'), // For SQLite
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
};

// Create Sequelize instance based on dialect
let sequelize;

if (dbConfig.dialect === 'mysql') {
    sequelize = new Sequelize(
        dbConfig.database,
        dbConfig.user,
        dbConfig.password,
        {
            host: dbConfig.host,
            port: dbConfig.port,
            dialect: 'mysql',
            logging: dbConfig.logging,
            dialectOptions: process.env.DB_SSL === 'true' ? {
                ssl: {
                    require: true,
                    rejectUnauthorized: true
                }
            } : {},
            pool: {
                max: 5,
                min: 0,
                acquire: 30000,
                idle: 10000
            }
        }
    );
} else {
    // SQLite configuration
    sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: dbConfig.storage,
        logging: dbConfig.logging,
    });
}

const connectDB = async () => {
    try {
        await sequelize.authenticate();
        console.log(`${dbConfig.dialect.toUpperCase()} Database connected successfully...`);

        // Sync models with database (force recreate for clean schema)
        await sequelize.sync({ force: false, alter: false });
        console.log('Database models synchronized...');
    } catch (err) {
        console.error('Error connecting to database:', err.message);
        console.error('Please check your database configuration in .env file');
        process.exit(1);
    }
};

module.exports = { sequelize, connectDB };
