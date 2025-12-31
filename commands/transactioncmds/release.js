const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  GeneralManagerRoleID,
  HeadCoachRoleID,
  freeAgentRoleID,
  TransactionsChannel,
} = require("../constants/constants");
const Teams = require("../../models/teams");
const { Op } = require("sequelize");
const { errorEmbed, warningEmbed } = require("../functions/embeds");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("release")
    .setDescription("Release a player from their team role.")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to release")
        .setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.member;
    const player = interaction.options.getUser("player");
    const member = interaction.guild.members.cache.get(player.id);

    const playerData = await getPlayerData(player.id);

    const userTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: user.roles.cache.map((role) => role.id) } },
    });

    const playerTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: member.roles.cache.map((role) => role.id) } },
    });

    const freeAgentRole = interaction.guild.roles.cache.get(freeAgentRoleID);
    const teamRole = interaction.guild.roles.cache.get(userTeamRole?.role);

    const channelToSend = await interaction.guild.channels.fetch(
      TransactionsChannel
    );

    const teamColor = interaction.guild.roles.cache.get(
      userTeamRole.role
    ).color;
    const teamEmoji = userTeamRole.emoji;
    const teamEmojiName = interaction.guild.emojis.cache.get(teamEmoji);
    const emojipng = `https://cdn.discordapp.com/emojis/${teamEmoji}.png`;

    if (
      !user.roles.cache.has(GeneralManagerRoleID) &&
      !user.roles.cache.has(HeadCoachRoleID)
    ) {
      return interaction.reply({
        embeds: [
          warningEmbed("You do not have permission to release players."),
        ],
        ephemeral: true,
      });
    }

    if (!member) {
      return interaction.reply({
        embeds: [warningEmbed("Player not found in this server.")],
        ephemeral: true,
      });
    }

    if (!playerTeamRole) {
      return interaction.reply({
        embeds: [warningEmbed(`<@${player.id}> does not belong to any team.`)],
        ephemeral: true,
      });
    }

    if (!userTeamRole || playerTeamRole.role !== userTeamRole.role) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `You can only release players from the <@&${userTeamRole.role}>`
          ),
        ],
        ephemeral: true,
      });
    }

    if (member.roles.cache.has(GeneralManagerRoleID)) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `<@${player.id}> is a General Manager and can not be released.`
          ),
        ],
        ephemeral: true,
      });
    }

    if (member.roles.cache.has(HeadCoachRoleID)) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `Please demote <@${player.id}> before releasing them from the  ${teamEmojiName} <@&${userTeamRole.role}>`
          ),
        ],
        ephemeral: true,
      });
    }

    try {
      const dataR = await getRobloxData.getUserInfo(playerData.robloxId);
      const avatarurl = await getRobloxData.getUserThumbnail(
        playerData.robloxId
      );
      const robloxProfileLink = `https://www.roblox.com/users/${dataR.id}/profile`;
      await member.roles.remove(teamRole);
      if (freeAgentRole) await member.roles.add(freeAgentRole);

      const confirmEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Release", iconURL: `${emojipng}` })
        .setDescription(
          `You have successfully released \`${member.user.username}\` <@${player.id}> from the ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .addFields({
          name: "Transaction Details",
          value: `[View Transaction](w)`,
        })
        .setFooter({
          text: `Released by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setThumbnail(avatarurl)
        .setColor(teamColor)
        .setAuthor({ name: "Release", iconURL: `${emojipng}` })
        .setDescription(
          `\`${member.user.username}\` has been released from the  ${teamEmojiName} <@&${userTeamRole.role}>.`
        )
        .addFields({
          name: "Roblox",
          value: `[${dataR.name}](${robloxProfileLink})`,
          inline: true,
        })
        .setFooter({
          text: `Released by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const sentMessage = await channelToSend.send({
        content: `<@${player.id}>`,
        embeds: [successEmbed],
      });
      const messageURL = `https://discord.com/channels/${interaction.guild.id}/${channelToSend.id}/${sentMessage.id}`;

      confirmEmbed.setFields({
        name: "Transaction Details",
        value: `[View Transaction](${messageURL})`,
      });

      await interaction.reply({ embeds: [confirmEmbed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        embeds: [
          errorEmbed(
            `There was an error while trying to release <@${player.id}>.`
          ),
        ],
        ephemeral: true,
      });
    }
  },
};
