const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const Teams = require("../../models/teams");
const { warningEmbed } = require("../functions/embeds");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");
const { Op } = require("sequelize");
const moment = require("moment");
module.exports = {
  data: new SlashCommandBuilder()
    .setName("profile")
    .setDescription("View a player's profile")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to view the profile")
        .setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.member;
    const player = interaction.options.getUser("player");

    const member =
      interaction.guild.members.cache.get(player.id) ||
      (await interaction.guild.members.fetch(player.id).catch(() => null));

    if (!member) {
      return interaction.reply({
        embeds: [warningEmbed("Player is not a member of this server.")],
        ephemeral: true,
      });
    }

    const playerData = await getPlayerData(player.id);

    if (!playerData) {
      return interaction.reply({
        embeds: [warningEmbed("Player profile not found.")],
        ephemeral: true,
      });
    }

    const time = moment(playerData.createdAt).format("LLL");
    const playerTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: member.roles.cache.map((role) => role.id) } },
    });

    try {
      const dataR = await getRobloxData.getUserInfo(playerData.robloxId);
      const avatarurl = await getRobloxData.getUserThumbnail(
        playerData.robloxId
      );
      const robloxProfileLink = `https://www.roblox.com/users/${dataR.id}/profile`;

      const teamEmoji = playerTeamRole
        ? interaction.guild.emojis.cache.get(playerTeamRole.emoji)
        : "N/A";

      // Check for suspendedGames and prepare the value
      const suspendedGames = playerData.suspendedGames
        ? playerData.suspendedGames
        : "None";

      const profileEmbed = new EmbedBuilder()
        .setThumbnail(avatarurl)
        .setColor(0x0074d3)
        .setTitle("Profile")
        .setDescription(`Profile data for <@${player.id}>`)
        .addFields(
          {
            name: "Roblox",
            value: `[${dataR.name}](${robloxProfileLink})`,
            inline: true,
          },
          {
            name: "Team",
            value: playerTeamRole
              ? `${teamEmoji} <@&${playerTeamRole.role}>`
              : "No team",
            inline: true,
          },
          { name: "Demands", value: `${playerData.demands}`, inline: true },
          { name: "Suspended", value: `${suspendedGames}`, inline: true },
          { name: "Created", value: `${time}`, inline: false }
        )
        .setFooter({
          text: `Requested by ${user.user.username}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      return interaction.reply({ embeds: [profileEmbed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        content: "An error occurred while fetching profile data.",
        ephemeral: true,
      });
    }
  },
};
