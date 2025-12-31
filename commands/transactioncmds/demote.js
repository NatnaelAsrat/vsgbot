const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  GeneralManagerRoleID,
  HeadCoachRoleID,
  TransactionsChannel,
} = require("../constants/constants");
const GroupManager = require("../functions/groupManager");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");

const Teams = require("../../models/teams");

const { Op } = require("sequelize");
const {
  errorEmbed,
  warningEmbed,
  successEmbed,
  logEmbed,
} = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("demote")
    .setDescription("Demote a Head Coach to a player.")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to demote")
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.guild.members.fetch();

    const user = interaction.member;
    const player = interaction.options.getUser("player");
    const member = interaction.guild.members.cache.get(player.id);
    const role = interaction.guild.roles.cache.get(HeadCoachRoleID);
    const playerData = await getPlayerData(player.id);

    const userTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: user.roles.cache.map((role) => role.id) } },
    });
    const playerTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: member.roles.cache.map((role) => role.id) } },
    });

    const channelToSend = await interaction.guild.channels.fetch(
      TransactionsChannel
    );

    const teamColor = interaction.guild.roles.cache.get(
      userTeamRole.role
    ).color;
    const teamEmoji = userTeamRole.emoji;
    const teamEmojiName = interaction.guild.emojis.cache.get(teamEmoji);
    const emojipng = `https://cdn.discordapp.com/emojis/${teamEmoji}.png`;

    if (!user.roles.cache.has(GeneralManagerRoleID)) {
      return interaction.reply({
        embeds: [warningEmbed("You do not have permission to demote players.")],
        ephemeral: true,
      });
    }

    if (!userTeamRole) {
      return interaction.reply({
        embeds: [warningEmbed("You do not belong to any team.")],
        ephemeral: true,
      });
    }

    if (!member) {
      return interaction.reply({
        embeds: [warningEmbed("Player not found in this server.")],
        ephemeral: true,
      });
    }

    if (!playerTeamRole || playerTeamRole.role !== userTeamRole.role) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `You can only demote players on the  ${teamEmojiName} <@&${userTeamRole.role}>`
          ),
        ],
        ephemeral: true,
      });
    }

    if (!member.roles.cache.has(HeadCoachRoleID)) {
      return interaction.reply({
        embeds: [warningEmbed(`<@${player.id}> is not a Head Coach.`)],
        ephemeral: true,
      });
    }

    try {
      const dataR = await getRobloxData.getUserInfo(playerData.robloxId);
      const avatarurl = await getRobloxData.getUserThumbnail(
        playerData.robloxId
      );
      const robloxProfileLink = `https://www.roblox.com/users/${dataR.id}/profile`;
      await member.roles.remove(role);
      const roleStatus = await GroupManager.verifyUserRole(
        playerData.robloxId,
        "Head Coach"
      );
      if (roleStatus) {
        await GroupManager.updateRoleProcess(
          playerData.robloxId,
          "League Player"
        );
      }
      const confirmEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Demotion", iconURL: `${emojipng}` })
        .setDescription(
          `You have demoted \`${member.user.username}\` <@${player.id}> from Head Coach of the  ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .addFields({
          name: "Transaction Details",
          value: `[View Transaction](w)`,
        })
        .setFooter({
          text: `Demoted by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setThumbnail(avatarurl)
        .setColor(teamColor)
        .setAuthor({ name: "Demotion", iconURL: `${emojipng}` })
        .setDescription(
          `\`${member.user.username}\` has been demoted from Head Coach of the  ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .addFields({
          name: "Roblox",
          value: `[${dataR.name}](${robloxProfileLink})`,
          inline: true,
        })
        .setFooter({
          text: `Demoted by ${user.user.tag}`,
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
            `There was an error while trying to demote <@${player.id}>.`
          ),
        ],
        ephemeral: true,
      });
    }
  },
};
