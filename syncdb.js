const Teams = require("./models/teams");
const Events = require("./models/events");
const Players = require("./models/vsgplayers");

Teams.sync({ force: true });
Events.sync({ force: true });
Players.sync({ force: true });
