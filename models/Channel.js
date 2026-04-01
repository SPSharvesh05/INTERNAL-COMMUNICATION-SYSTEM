const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Channel = sequelize.define('Channel', {
    channel_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    department: {
        type: DataTypes.STRING,
        allowNull: false
    },
    created_by: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    }
}, {
    timestamps: true,
    tableName: 'Channels'
});

module.exports = Channel;
