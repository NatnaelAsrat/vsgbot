const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  GeneralManagerRoleID,
  HeadCoachRoleID,
} = require("../constants/constants");
const Teams = require("../../models/teams");
const { errorEmbed } = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("roster")
    .setDescription("View all players on a team.")
    .addRoleOption((option) =>
      option
        .setName("team")
        .setDescription("The team to view players from")
        .setRequired(true)
    ),

  async execute(interaction) {
    const teamRole = interaction.options.getRole("team");

    const TeamRole = await Teams.findOne({ where: { role: teamRole.id } });

    const teamColor = interaction.guild.roles.cache.get(TeamRole.role).color;
    const teamEmoji = TeamRole.emoji;
    const emojipng = `https://cdn.discordapp.com/emojis/${teamEmoji}.png`;

    await interaction.guild.members.fetch();

    const playersOnTeam = Array.from(
      interaction.guild.members.cache
        .filter((member) => member.roles.cache.has(teamRole.id))
        .values()
    );

    const playerCount = playersOnTeam.length;

    if (!TeamRole) {
      return interaction.reply({
        embeds: [
          errorEmbed(
            `The role <@&${teamRole.id}> is not associated with any team in the database.`
          ),
        ],
        ephemeral: true,
      });
    }

    if (playerCount === 0) {
      return interaction.reply({
        embeds: [
          errorEmbed(`There are no players on the team <@&${teamRole.id}>.`),
        ],
        ephemeral: true,
      });
    }

    const generalManagers = playersOnTeam.filter((member) =>
      member.roles.cache.has(GeneralManagerRoleID)
    );
    const headCoaches = playersOnTeam.filter((member) =>
      member.roles.cache.has(HeadCoachRoleID)
    );
    const otherPlayers = playersOnTeam.filter(
      (member) =>
        !member.roles.cache.has(GeneralManagerRoleID) &&
        !member.roles.cache.has(HeadCoachRoleID)
    );

    const embed = new EmbedBuilder()
      .setColor(teamColor)
      .setTitle(`Players on ${teamRole.name}`)
      .setThumbnail(`${emojipng}`)
      .setFooter({
        text: `${playerCount} ${playerCount === 1 ? "player" : "players"}`,
      });

    embed.addFields(
      {
        name: "General Manager",
        value:
          generalManagers.length > 0
            ? generalManagers
                .map((member) => `\`${member.user.username}\` <@${member.id}> `)
                .join("\n")
            : "None",
        inline: true,
      },
      {
        name: "Head Coach",
        value:
          headCoaches.length > 0
            ? headCoaches
                .map((member) => `\`${member.user.username}\` <@${member.id}> `)
                .join("\n")
            : "None",
        inline: true,
      },
      {
        name: "Players",
        value:
          otherPlayers.length > 0
            ? otherPlayers
                .map(
                  (member, index) =>
                    `${index + 1}. \`${member.user.username}\` <@${member.id}> `
                )
                .join("\n")
            : "None",
        inline: false,
      }
    );

    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
