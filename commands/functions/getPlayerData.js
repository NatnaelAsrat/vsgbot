const Players = require("../../models/vsgplayers");

async function getPlayerData(discordId) {
  try {
    const playerData = await Players.findOne({ where: { discordId } });

    if (!playerData) {
      console.log(`No player found with Discord ID: ${discordId}`);
      return null;
    }

    return playerData;
  } catch (error) {
    console.error("Error fetching player data:", error);
    throw error;
  }
}

module.exports = { getPlayerData };
