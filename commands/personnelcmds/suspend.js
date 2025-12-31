const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  LeaguePersonnelID,
  SuspensionsChannelID,
  SuspendedRoleID,
  BotAllAccess,
} = require("../constants/constants");
const Players = require("../../models/vsgplayers");
const { errorEmbed, warningEmbed } = require("../functions/embeds");
const GroupManager = require("../functions/groupManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("suspend")
    .setDescription("Suspend a player")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to suspend")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for suspension")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("weeks")
        .setDescription("The number of weeks the player is suspended")
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const user = interaction.member;
    const player = interaction.options.getUser("player");
    const reason = interaction.options.getString("reason");
    const weeks = interaction.options.getInteger("weeks");

    try {
      const member = await interaction.guild.members.fetch(player.id);
      const playerDB = await Players.findOne({
        where: { discordId: player.id },
      });
      const channelToSend = await interaction.guild.channels.fetch(
        SuspensionsChannelID
      );

      const validRoles =
        user.roles.cache.has(LeaguePersonnelID) ||
        user.roles.cache.has(BotAllAccess);

      if (!validRoles) {
        return interaction.followUp({
          embeds: [
            warningEmbed("You need League Personnel Role to run this command"),
          ],
          ephemeral: true,
        });
      }

      if (member.roles.cache.has(SuspendedRoleID)) {
        return interaction.followUp({
          embeds: [
            warningEmbed(
              `<@${member.id}> (\`${member.user.username}\`) is already suspended`
            ),
          ],
          ephemeral: true,
        });
      }

      const roleStatus = await GroupManager.verifyUserRole(
        playerDB.robloxId,
        "League Player"
      );

      if (!playerDB && !roleStatus) {
        return interaction.followUp({
          embeds: [errorEmbed("Player record not found in database")],
          ephemeral: true,
        });
      }

      if (roleStatus && playerDB) {
        playerDB.suspendedGames = weeks;
        await playerDB.save();
        await GroupManager.updateRoleProcess(playerDB.robloxId, "Suspended");
      }

      await member.roles.add(SuspendedRoleID);

      const confirmEmbed = new EmbedBuilder()
        .setColor("#FF0000")
        .setTitle("Suspended Player")
        .setDescription(
          `You have suspended <@${member.id}> (\`${member.user.username}\`) for ${weeks} weeks for reason: **${reason}**`
        )
        .addFields({
          name: "Suspension Details",
          value: `[View Suspension](w)`,
        })
        .setFooter({
          text: `Suspended by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setColor("#FF0000")
        .setTitle("Suspended Player")
        .setDescription(
          `<@${member.id}> (\`${member.user.username}\`) is suspended for ${weeks} weeks for reason: **${reason}**`
        )
        .setFooter({
          text: `Suspended by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const sentMessage = await channelToSend.send({ embeds: [successEmbed] });
      const messageURL = `https://discord.com/channels/${interaction.guild.id}/${channelToSend.id}/${sentMessage.id}`;

      confirmEmbed.setFields({
        name: "Transaction Details",
        value: `[View Transaction](${messageURL})`,
      });

      return interaction.followUp({ embeds: [confirmEmbed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.followUp({
        embeds: [errorEmbed(`Error: ${error.message}`)],
        ephemeral: true,
      });
    }
  },
};
