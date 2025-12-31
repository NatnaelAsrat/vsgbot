const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  LeaguePersonnelID,
  TransactionsChannel,
  GeneralManagerRoleID,
  freeAgentRoleID,
  BotAllAccess,
} = require("../constants/constants");

const { errorEmbed, warningEmbed } = require("../functions/embeds");
const Teams = require("../../models/teams");
const GroupManager = require("../functions/groupManager");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setfo")
    .setDescription("Set a FO")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to be roled Franchise Owner")
        .setRequired(true)
    )
    .addRoleOption((option) =>
      option.setName("team").setDescription("Select team").setRequired(true)
    ),

  async execute(interaction) {
    await interaction.guild.members.fetch();
    const user = interaction.member;
    const player = interaction.options.getUser("player");
    const member = interaction.guild.members.cache.get(player.id);
    const role = interaction.guild.roles.cache.get(GeneralManagerRoleID);
    const teamRole = interaction.options.getRole("team");
    const freeAgentRole = interaction.guild.roles.cache.get(freeAgentRoleID);
    const channelToSend = await interaction.guild.channels.fetch(
      TransactionsChannel
    );

    const teamData = await Teams.findOne({ where: { role: teamRole.id } });
    if (!teamData) {
      return interaction.reply({
        embeds: [
          warningEmbed(`The selected team <@&${teamRole.id}> is not valid.`),
        ],
        ephemeral: true,
      });
    }

    const teamColor = teamRole.color;
    const teamEmoji = teamData.emoji
      ? interaction.guild.emojis.cache.get(teamData.emoji)
      : null;
    const emojipng = teamEmoji
      ? `https://cdn.discordapp.com/emojis/${teamData.emoji}.png`
      : null;

    const currentFO = interaction.guild.members.cache.find(
      (m) =>
        m.roles.cache.has(GeneralManagerRoleID) &&
        m.roles.cache.has(teamRole.id)
    );

    const validRoles =
      user.roles.cache.has(LeaguePersonnelID) ||
      user.roles.cache.has(BotAllAccess);
    if (!validRoles) {
      return interaction.reply({
        embeds: [
          warningEmbed("You do not have permission to promote players."),
        ],
        ephemeral: true,
      });
    }
    if (member.roles.cache.has(GeneralManagerRoleID)) {
      return interaction.reply({
        embeds: [warningEmbed(`<@${player.id}> is already a Franchise Owner.`)],
        ephemeral: true,
      });
    }
    if (currentFO) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `There is already a FO for the ${teamEmoji || teamRole.name} <@&${
              teamRole.id
            }>: <@${currentFO.id}>.`
          ),
        ],
        ephemeral: true,
      });
    }

    try {
      const playerData = await getPlayerData(player.id);
      const dataR = await getRobloxData.getUserInfo(playerData.robloxId);
      const avatarurl = await getRobloxData.getUserThumbnail(
        playerData.robloxId
      );
      const robloxProfileLink = `https://www.roblox.com/users/${dataR.id}/profile`;
      const hasLeaguePlayerRole = await GroupManager.verifyUserRole(
        playerData.robloxId,
        "League Player"
      );
      const hasHeadCoachRole = await GroupManager.verifyUserRole(
        playerData.robloxId,
        "Head Coach"
      );

      if (hasLeaguePlayerRole || hasHeadCoachRole) {
        await GroupManager.updateRoleProcess(
          playerData.robloxId,
          "Franchise Owner"
        );
      }

      await member.roles.add(role);
      await member.roles.add(teamRole);
      await member.roles.remove(freeAgentRole);

      const confirmEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({
          name: "Franchise Owner",
          iconURL: emojipng || interaction.client.user.displayAvatarURL(),
        })
        .setDescription(
          `You have promoted \`${member.user.username}\` <@${
            player.id
          }> to Franchise Owner of the ${teamEmoji || ""} <@&${teamRole.id}>`
        )
        .addFields({
          name: "Transaction Details",
          value: `[View Transaction](w)`,
        })
        .setFooter({
          text: `Changed by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setThumbnail(avatarurl)
        .setColor(teamColor)
        .setAuthor({
          name: "Franchise Owner",
          iconURL: emojipng || interaction.client.user.displayAvatarURL(),
        })
        .setDescription(
          `\`${
            member.user.username
          }\` has been promoted to Franchise Owner of the ${
            teamEmoji || ""
          } <@&${teamRole.id}>`
        )
        .addFields({
          name: "Roblox",
          value: `[${dataR.name}](${robloxProfileLink})`,
          inline: true,
        })
        .setFooter({
          text: `Changed by ${user.user.tag}`,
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
            `There was an error while trying to promote <@${player.id}> to FO.`
          ),
        ],
        ephemeral: true,
      });
    }
  },
};
