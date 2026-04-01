# MySQL Migration Guide

This directory contains SQL files to migrate your SQLite database to MySQL.

## Prerequisites

1. **Install MySQL Server** on your system
2. **Create MySQL user** with privileges to create databases
3. **Update .env file** with your MySQL credentials

## Migration Steps

### 1. Install MySQL (if not already installed)

**Windows:**
- Download MySQL Installer from https://dev.mysql.com/downloads/installer/
- Run installer and follow setup wizard
- Set root password to '1234' (or update .env accordingly)

**Alternative - Using XAMPP:**
- Download XAMPP from https://www.apachefriends.org/
- Install and start MySQL service
- Default credentials: root / (empty password)

### 2. Update Environment Variables

Edit your `backend/.env` file:

```env
DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=your_mysql_password
DB_NAME=orgconnect
```

### 3. Run Migration Scripts

Execute the SQL files in order:

```bash
mysql -u root -p < 01_schema.sql
mysql -u root -p < 02_data.sql
```

Or use MySQL Workbench to execute the files.

### 4. Test the Application

```bash
cd backend
npm start
```

## Troubleshooting

- **Connection refused**: Make sure MySQL service is running
- **Access denied**: Check username/password in .env
- **Port conflict**: Change DB_PORT if 3306 is in use
- **Import errors**: Check MySQL error logs

## Rollback

To rollback to SQLite, change DB_DIALECT back to 'sqlite' in .env file.
