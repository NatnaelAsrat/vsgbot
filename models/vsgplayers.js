const Sequelize = require("sequelize");
const sequelize = require("../database/db");

const Players = sequelize.define("Players", {
  playerId: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  discordId: {
    type: Sequelize.STRING,
    allowNull: false,
    unique: true,
  },
  robloxId: {
    type: Sequelize.STRING,
    allowNull: false,
    unique: true,
  },
  demands: {
    type: Sequelize.INTEGER,
  },
  value: {
    type: Sequelize.INTEGER,
  },
  status: {
    type: Sequelize.STRING,
    defaultValue: "active",
  },
  leftAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  suspendedGames: {
    type: Sequelize.INTEGER,
    allowNull: true,
  },
});

module.exports = Players;
