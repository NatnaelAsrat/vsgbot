const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { LeaguePersonnelID, BotAllAccess } = require("../constants/constants");
const Teams = require("../../models/teams");
const { errorEmbed, warningEmbed } = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("addteam")
    .setDescription("Add a new team with an emoji.")
    .addRoleOption((option) =>
      option
        .setName("role")
        .setDescription("The team to add to the database")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("emoji")
        .setDescription("The emoji ID to assign to the team")
        .setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.member;
    const team = interaction.options.getRole("role");
    const emoji = interaction.options.getString("emoji");
    const teamEmoji = interaction.guild.emojis.cache.get(emoji);

    const validRoles =
      user.roles.cache.has(LeaguePersonnelID) ||
      user.roles.cache.has(BotAllAccess);
    if (!validRoles) {
      return interaction.reply({
        embeds: [
          warningEmbedEmbed(`You need the League Personnel role to add teams.`),
        ],
        ephemeral: true,
      });
    }

    try {
      const existingTeam = await Teams.findOne({
        where: {
          role: team.id,
        },
      });
      if (existingTeam) {
        return interaction.reply({
          embeds: [
            warningEmbedEmbed(
              `A team with the role "${team.name}" already exists.`
            ),
          ],
          ephemeral: true,
        });
      }

      const newTeam = await Teams.create({
        role: team.id,
        emoji: emoji,
        addedby: user.id,
      });

      const embed = new EmbedBuilder()
        .setColor(0x0074d3)
        .setDescription(
          `The "${team.name}" with emoji ${teamEmoji} has been added.`
        )
        .setFooter({
          text: `Added by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        embeds: [
          errorEmbed(
            `There was an error adding the team. Please try again. ${error}`
          ),
        ],
        ephemeral: true,
      });
    }
  },
};
