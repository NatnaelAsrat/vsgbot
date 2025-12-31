const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  GeneralManagerRoleID,
  HeadCoachRoleID,
  TransactionsChannel,
} = require("../constants/constants");
const Teams = require("../../models/teams");
const { Op } = require("sequelize");
const {
  errorEmbed,
  warningEmbed,
  successEmbed,
  logEmbed,
} = require("../functions/embeds");
const GroupManager = require("../functions/groupManager");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("promote")
    .setDescription("Promote a player to Head Coach.")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to promote to Head Coach")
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
        embeds: [
          warningEmbed("You do not have permission to promote players."),
        ],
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
            `You can only promote players on the  ${teamEmojiName} <@&${userTeamRole.role}>.`
          ),
        ],
        ephemeral: true,
      });
    }

    if (member.roles.cache.has(HeadCoachRoleID)) {
      return interaction.reply({
        embeds: [warningEmbed(`<@${player.id}> is already a Head Coach.`)],
        ephemeral: true,
      });
    }

    // Check if there is already a Head Coach for the team
    const currentHeadCoach = interaction.guild.members.cache.find(
      (m) =>
        m.roles.cache.has(HeadCoachRoleID) &&
        m.roles.cache.has(userTeamRole.role)
    );

    if (currentHeadCoach) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `There is already a Head Coach for the ${teamEmojiName} <@&${userTeamRole.role}>: <@${currentHeadCoach.id}>. Please demote the current Head Coach before promoting a new one.`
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
      const roleStatus = await GroupManager.verifyUserRole(
        playerData.robloxId,
        "League Player"
      );
      if (roleStatus) {
        await GroupManager.updateRoleProcess(playerData.robloxId, "Head Coach");
      }
      await member.roles.add(role);
      const confirmEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Promotion", iconURL: `${emojipng}` })
        .setDescription(
          `You have promoted \`${member.user.username}\` <@${player.id}> to Head Coach of the ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .addFields({
          name: "Transaction Details",
          value: `[View Transaction](w)`,
        })
        .setFooter({
          text: `Promoted by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setThumbnail(avatarurl)
        .setColor(teamColor)
        .setAuthor({ name: "Promotion", iconURL: `${emojipng}` })
        .setDescription(
          `\`${member.user.username}\` has been promoted to Head Coach of the ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .addFields({
          name: "Roblox",
          value: `[${dataR.name}](${robloxProfileLink})`,
          inline: true,
        })
        .setFooter({
          text: `Promoted by ${user.user.tag}`,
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
            `There was an error while trying to promote <@${player.id}>.`
          ),
        ],
        ephemeral: true,
      });
    }
  },
};
