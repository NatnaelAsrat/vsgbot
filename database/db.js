const Sequelize = require("sequelize");

const sequelize = new Sequelize("database", "user", "password", {
  dialect: "sqlite",
  logging: false,
  // SQLite only
  storage: "database.sqlite",
});

module.exports = sequelize;
