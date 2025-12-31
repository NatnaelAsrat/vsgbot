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
    .setName("unsuspend")
    .setDescription("Unsuspend a player")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to free from suspension")
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const user = interaction.member;
    const player = interaction.options.getUser("player");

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

      if (!member.roles.cache.has(SuspendedRoleID)) {
        return interaction.followUp({
          embeds: [
            warningEmbed(
              `<@${member.id}> (\`${member.user.username}\`) is not suspended`
            ),
          ],
          ephemeral: true,
        });
      }

      const roleStatus = await GroupManager.verifyUserRole(
        playerDB.robloxId,
        "Suspended"
      );

      if (!playerDB) {
        return interaction.followUp({
          embeds: [errorEmbed("Player record not found in database")],
          ephemeral: true,
        });
      }
      if (playerDB) {
        playerDB.suspendedGames = null;
        await playerDB.save();
        if (roleStatus) {
          await GroupManager.updateRoleProcess(
            playerDB.robloxId,
            "League Player"
          );
        }
      }

      await member.roles.remove(SuspendedRoleID);

      const confirmEmbed = new EmbedBuilder()
        .setColor(0x0074d3)
        .setTitle("Unsuspended Player")
        .setDescription(
          `You have freed <@${member.id}> (\`${member.user.username}\`) from their suspension.`
        )
        .addFields({
          name: "Unsuspension Details",
          value: `[View Details](w)`,
        })
        .setFooter({
          text: `Unsuspended by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setColor(0x0074d3)
        .setTitle("Unsuspended Player")
        .setDescription(
          `<@${member.id}> (\`${member.user.username}\`) has been unsuspended.`
        )
        .setFooter({
          text: `Unsuspended by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const sentMessage = await channelToSend.send({ embeds: [successEmbed] });
      const messageURL = `https://discord.com/channels/${interaction.guild.id}/${channelToSend.id}/${sentMessage.id}`;

      confirmEmbed.setFields({
        name: "Free Details",
        value: `[View Details](${messageURL})`,
      });

      await interaction.followUp({ embeds: [confirmEmbed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.followUp({
        embeds: [errorEmbed(`Error: ${error.message}`)],
        ephemeral: true,
      });
    }
  },
};
