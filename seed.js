const { sequelize } = require('./config/db');
const Channel = require('./models/Channel');
const User = require('./models/User');

const seed = async () => {
    try {
        // Don't sync here, assume tables are already created by the server
        // await sequelize.sync({ alter: true });

        // Create a default admin user if none exists
        let adminUser = await User.findOne({ where: { email: 'admin@spsconnect.com' } });
        if (!adminUser) {
            adminUser = await User.create({
                name: 'Admin',
                email: 'admin@spsconnect.com',
                password: 'admin123', // This will be hashed by the hook
                role: 'admin',
                department: 'IT',
                isActive: true
            });
            console.log('Admin user created!');
        }

        const channels = [
            { name: 'General', department: 'All', created_by: adminUser.id },
            { name: 'Announcements', department: 'All', created_by: adminUser.id },
            { name: 'Random', department: 'All', created_by: adminUser.id }
        ];

        for (const ch of channels) {
            const existingChannel = await Channel.findOne({ where: { name: ch.name } });
            if (!existingChannel) {
                await Channel.create(ch);
                console.log(`Channel '${ch.name}' created`);
            } else {
                console.log(`Channel '${ch.name}' already exists`);
            }
        }

        const testUsers = [
            { name: 'John Doe', email: 'john@example.com', password: 'password123', role: 'user', department: 'Engineering' },
            { name: 'Jane Smith', email: 'jane@example.com', password: 'password123', role: 'user', department: 'Marketing' },
            { name: 'Bob Johnson', email: 'bob@example.com', password: 'password123', role: 'dept_head', department: 'HR' }
        ];

        for (const userData of testUsers) {
            const existingUser = await User.findOne({ where: { email: userData.email } });
            if (!existingUser) {
                await User.create({
                    ...userData,
                    isActive: true
                });
                console.log(`User '${userData.name}' created`);
            } else {
                console.log(`User '${userData.name}' already exists`);
            }
        }
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
};

seed();
