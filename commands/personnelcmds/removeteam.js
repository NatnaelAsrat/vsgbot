const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { LeaguePersonnelID, BotAllAccess } = require("../constants/constants");
const Teams = require("../../models/teams");
const { errorEmbed } = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("removeteam")
    .setDescription("Remove a team from the database.")
    .addRoleOption((option) =>
      option
        .setName("role")
        .setDescription("The role of the team to remove")
        .setRequired(true)
    ),

  async execute(interaction) {
    const role = interaction.options.getRole("role");
    const user = interaction.member;
    const validRoles =
      user.roles.cache.has(LeaguePersonnelID) ||
      user.roles.cache.has(BotAllAccess);
    if (!validRoles) {
      return interaction.reply({
        embeds: [
          errorEmbed(`You need the League Personnel role to remove teams.`),
        ],
        ephemeral: true,
      });
    }

    try {
      const teamToRemove = await Teams.findOne({ where: { role: role.id } });

      if (!teamToRemove) {
        return interaction.reply({
          embeds: [errorEmbed(`No team found with the role <@&${role.id}>.`)],
          ephemeral: true,
        });
      }

      await Teams.destroy({ where: { role: role.id } });

      const embed = new EmbedBuilder()
        .setColor("#00FF00")
        .setDescription(
          `The team <@&${role.id}> has been removed successfully.`
        )
        .setFooter({
          text: `Removed by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        content: "An error occurred while trying to remove the team.",
        ephemeral: true,
      });
    }
  },
};
