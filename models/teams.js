const Sequelize = require("sequelize");
const sequelize = require("../database/db");

const Teams = sequelize.define("Teams", {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  role: {
    type: Sequelize.STRING,
  },
  emoji: {
    type: Sequelize.STRING,
  },
  addedby: {
    type: Sequelize.STRING,
  },
});

module.exports = Teams;
