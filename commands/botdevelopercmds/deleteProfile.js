const { SlashCommandBuilder } = require("discord.js");
const Players = require("../../models/vsgplayers");
const {
  successEmbed,
  errorEmbed,
  warningEmbed,
} = require("../functions/embeds");
const { BotDeveloper } = require("../constants/constants");
const GroupManager = require("../functions/groupManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("deleteprofile")
    .setDescription("Delete a specific player's profile from the database.")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The Discord user to delete.")
        .setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.member;
    const targetUser = interaction.options.getUser("user");

    if (!user.roles.cache.has(BotDeveloper)) {
      return interaction.reply({
        embeds: [
          warningEmbed("You have to be a Bot Developer to run this command."),
        ],
        ephemeral: true,
      });
    }

    try {
      const player = await Players.findOne({
        where: { discordId: targetUser.id },
      });

      if (!player) {
        return interaction.reply({
          embeds: [warningEmbed(`No profile found for <@${targetUser.id}>.`)],
          ephemeral: true,
        });
      }

      const robloxID = player.robloxId;

      // Handle Roblox group role removal
      const roleStatus = await GroupManager.verifyUserRole(
        robloxID,
        "League Player"
      );
      if (roleStatus) {
        await GroupManager.updateRoleProcess(robloxID, "Fan");
      }

      // Remove the player from the database
      await Players.destroy({ where: { discordId: targetUser.id } });

      return interaction.reply({
        embeds: [
          successEmbed(
            `Profile for <@${targetUser.id}> has been successfully deleted from the database.`
          ),
        ],
      });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        embeds: [
          errorEmbed(
            `Failed to delete the profile for <@${targetUser.id}>. Please try again.`
          ),
        ],
        ephemeral: true,
      });
    }
  },
};
