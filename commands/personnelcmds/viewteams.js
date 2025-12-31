const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const Teams = require("../../models/teams");
const { errorEmbed } = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("viewteams")
    .setDescription("View the teams and their details"),

  async execute(interaction) {
    const user = interaction.member;
    try {
      const teams = await Teams.findAll();

      if (teams.length === 0) {
        return interaction.reply({
          embeds: [errorEmbed("No teams found in the database.")],
          ephemeral: true,
        });
      }

      const embed = new EmbedBuilder()
        .setTitle("Teams in VSG")
        .setColor(0x0074d3)
        .setDescription(` Count: ${teams.length}`)
        .setFooter({
          text: `Requested by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      teams.forEach((team) => {
        const teamRole = `<@&${team.role}>` || "Unknown Role";
        const creator = `<@${team.addedby}>`;

        const teamInfo = `**Role:** ${teamRole}\n**Emoji:** ${interaction.guild.emojis.cache.get(
          team.emoji
        )}\n **Created By:** ${creator}`;

        embed.addFields({ name: "Team", value: teamInfo, inline: false });
      });

      return interaction.reply({ embeds: [embed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        content: "An error occurred while fetching team data.",
        ephemeral: true,
      });
    }
  },
};
