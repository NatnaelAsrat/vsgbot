const Sequelize = require("sequelize");
const sequelize = require("../database/db");

const Events = sequelize.define("Events", {
  eventId: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  displayId: {
    type: Sequelize.STRING,
  },
  referee: {
    type: Sequelize.STRING,
  },
  streamer: {
    type: Sequelize.STRING,
  },
  addedby: {
    type: Sequelize.STRING,
  },
});

module.exports = Events;
