const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { LeaguePersonnelID, BotAllAccess } = require("../constants/constants");
const Teams = require("../../models/teams");
const { errorEmbed, successEmbed } = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("removeallteams")
    .setDescription("Remove all teams from the database."),

  async execute(interaction) {
    const user = interaction.member;
    const validRoles =
      user.roles.cache.has(LeaguePersonnelID) ||
      user.roles.cache.has(BotAllAccess);

    if (!validRoles) {
      return interaction.reply({
        embeds: [
          errorEmbed(`You need the League Personnel role to remove all teams.`),
        ],
        ephemeral: true,
      });
    }

    try {
      // Fetch all teams from the database
      const allTeams = await Teams.findAll();

      if (allTeams.length === 0) {
        return interaction.reply({
          embeds: [errorEmbed(`There are no teams to remove.`)],
          ephemeral: true,
        });
      }

      // Remove all teams from the database
      await Teams.destroy({ where: {}, truncate: true });

      const embed = new EmbedBuilder()
        .setColor("#00FF00")
        .setDescription(`All teams have been removed successfully.`)
        .setFooter({
          text: `Removed by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        content: "An error occurred while trying to remove all teams.",
        ephemeral: true,
      });
    }
  },
};
