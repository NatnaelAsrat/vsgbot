const Players = require("../../models/vsgplayers");
const GroupManager = require("../functions/groupManager");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");

async function handleUserLeave(member) {
  const discordId = member.id;

  console.log(`User with Discord ID ${discordId} has left the server.`);

  try {
    const player = await Players.findOne({ where: { discordId } });
    const playerData = await getPlayerData(member.id);

    if (player) {
      await GroupManager.updateRoleProcess(playerData.robloxId, "Fan");
      await player.update({
        status: "inactive",
        leftAt: new Date(),
      });
      console.log(
        `Player with Discord ID ${discordId} has been marked as inactive, left at ${player.leftAt}.`
      );
    } else {
      console.log(`No profile found for user with Discord ID ${discordId}.`);
    }
  } catch (error) {
    console.error("Error handling user leave:", error);
  }
}
async function handleMemberRejoin(member) {
  const discordId = member.id;

  try {
    const existingPlayer = await Players.findOne({ where: { discordId } });
    const playerData = await getPlayerData(member.id);
    if (existingPlayer) {
      await GroupManager.updateRoleProcess(
        playerData.robloxId,
        "League Player"
      );
      existingPlayer.status = "active";
      existingPlayer.leftAt = null;
      await existingPlayer.save();
      console.log(
        `Updated player profile for <@${discordId}>: status set to active.`
      );
    } else {
      console.log(`No existing profile found for <@${discordId}>.`);
    }
  } catch (error) {
    console.error("Error updating player profile on rejoin:", error);
  }
}

module.exports = { handleMemberRejoin, handleUserLeave };
