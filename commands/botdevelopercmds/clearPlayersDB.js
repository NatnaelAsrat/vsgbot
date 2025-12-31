const { SlashCommandBuilder } = require("discord.js");
const Players = require("../../models/vsgplayers");
const {
  successEmbed,
  errorEmbed,
  warningEmbed,
} = require("../functions/embeds");
const { BotDeveloper } = require("../constants/constants");
const sequelize = require("../../database/db");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");
const GroupManager = require("../functions/groupManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("clearplayersdb")
    .setDescription("Clear all data from the database and reset playerId"),

  async execute(interaction) {
    const user = interaction.member;
    if (!user.roles.cache.has(BotDeveloper)) {
      return interaction.reply({
        embeds: [
          warningEmbed("You have to be a Bot Developer to run this command."),
        ],
        ephemeral: true,
      });
    }
    try {
      const allPlayers = await Players.findAll();

      for (const player of allPlayers) {
        if (player.discordId) {
          const robloxID = player.robloxId;
          const roleStatus = await GroupManager.verifyUserRole(
            robloxID,
            "League Player"
          );

          if (roleStatus) {
            await GroupManager.updateRoleProcess(robloxID, "Fan");
          }
        }
      }

      await Players.destroy({ where: {}, truncate: true });
      await sequelize.query(
        "DELETE FROM sqlite_sequence WHERE name = 'Players';"
      );
      await interaction.reply({
        embeds: [
          successEmbed("Database cleared and playerId reset successfully."),
        ],
      });
    } catch (error) {
      console.error(error);
      await interaction.reply({
        embeds: [
          errorEmbed("Failed to clear the database and reset playerId."),
        ],
        ephemeral: true,
      });
    }
  },
};
