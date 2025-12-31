const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  GeneralManagerRoleID,
  HeadCoachRoleID,
  freeAgentRoleID,
  DemandsChannelID,
} = require("../constants/constants");

const Teams = require("../../models/teams");
const Players = require("../../models/vsgplayers");

const { Op } = require("sequelize");
const {
  errorEmbed,
  warningEmbed,
  successEmbed,
  logEmbed,
} = require("../functions/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("demand")
    .setDescription("Demand from your current team"),

  async execute(interaction) {
    const user = interaction.user;
    const member = interaction.guild.members.cache.get(interaction.user.id);

    const userTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: member.roles.cache.map((role) => role.id) } },
    });

    const channelToSend = await interaction.guild.channels.fetch(
      DemandsChannelID
    );

    if (!userTeamRole) {
      return interaction.reply({
        embeds: [warningEmbed("You are not on a team")],
        ephemeral: true,
      });
    }

    const teamColor = interaction.guild.roles.cache.get(
      userTeamRole.role
    ).color;
    const teamEmoji = userTeamRole.emoji;
    const teamEmojiName = interaction.guild.emojis.cache.get(teamEmoji);
    const emojipng = `https://cdn.discordapp.com/emojis/${teamEmoji}.png`;

    const playerDB = await Players.findOne({ where: { discordId: user.id } });
    let playerDemandCount = playerDB.demands;

    if (member.roles.cache.has(GeneralManagerRoleID)) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            "You are the General Manager, you can not demand from your team."
          ),
        ],
        ephemeral: true,
      });
    }

    if (playerDemandCount === 0) {
      return interaction.reply({
        embeds: [warningEmbed("You are out of demands.")],
        ephemeral: true,
      });
    }

    try {
      if (playerDB) {
        playerDB.demands -= 1;
        await playerDB.save();
      } else {
        return interaction.reply({
          embeds: [errorEmbed("Player record not found in database")],
          ephemeral: true,
        });
      }

      await member.roles.remove(userTeamRole.role);
      await member.roles.remove(HeadCoachRoleID);
      await member.roles.add(freeAgentRoleID);
      const confirmEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Demand", iconURL: `${emojipng}` })
        .setDescription(
          `You have demanded a release from ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .addFields({
          name: "Transaction Details",
          value: `[View Transaction](w)`,
        })
        .setFooter({
          text: `Demands left for ${member.user.tag}: ${playerDemandCount - 1}`,
          iconURL: member.user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Demand", iconURL: `${emojipng}` })
        .setDescription(
          `\`${member.user.username}\` <@${member.id}> has demanded from ${teamEmojiName} <@&${userTeamRole.role}>`
        )
        .setFooter({
          text: `Demands left for ${member.user.tag}: ${playerDemandCount - 1}`,
          iconURL: member.user.displayAvatarURL(),
        })
        .setTimestamp();

      const sentMessage = await channelToSend.send({ embeds: [successEmbed] });
      const messageURL = `https://discord.com/channels/${interaction.guild.id}/${channelToSend.id}/${sentMessage.id}`;

      confirmEmbed.setFields({
        name: "Transaction Details",
        value: `[View Transaction](${messageURL})`,
      });
      await interaction.reply({ embeds: [confirmEmbed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        embeds: [errorEmbed(`There was an error while trying demand.`)],
        ephemeral: true,
      });
    }
  },
};
