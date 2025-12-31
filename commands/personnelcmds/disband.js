const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  LeaguePersonnelID,
  GeneralManagerRoleID,
  HeadCoachRoleID,
  freeAgentRoleID,
  TransactionsChannel,
  BotAllAccess,
} = require("../constants/constants");
const Teams = require("../../models/teams");
const { errorEmbed, warningEmbed } = require("../functions/embeds");
const { getPlayerData } = require("../functions/getPlayerData");
const getRobloxData = require("../functions/robloxData");
const GroupManager = require("../functions/groupManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("disband")
    .setDescription("Select team to disband.")
    .addRoleOption((option) =>
      option
        .setName("team")
        .setDescription("The team to disband")
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const teamRole = interaction.options.getRole("team");
    const user = interaction.member;

    const TeamRole = await Teams.findOne({ where: { role: teamRole.id } });

    await interaction.guild.members.fetch();

    const FreeAgentRole = interaction.guild.roles.cache.get(freeAgentRoleID);
    const GeneralManagerRole =
      interaction.guild.roles.cache.get(GeneralManagerRoleID);
    const HeadCoachRole = interaction.guild.roles.cache.get(HeadCoachRoleID);

    const teamColor = interaction.guild.roles.cache.get(TeamRole.role).color;
    const teamEmoji = TeamRole.emoji;
    const emojipng = `https://cdn.discordapp.com/emojis/${teamEmoji}.png`;

    const channelToSend = await interaction.guild.channels.fetch(
      TransactionsChannel
    );

    const playersOnTeam = Array.from(
      interaction.guild.members.cache
        .filter((member) => member.roles.cache.has(teamRole.id))
        .values()
    );
    const validRoles =
      user.roles.cache.has(LeaguePersonnelID) ||
      user.roles.cache.has(BotAllAccess);
    if (!validRoles) {
      return interaction.followUp({
        embeds: [
          warningEmbed(`You need the League Personnel role to disband teams.`),
        ],
        ephemeral: true,
      });
    }

    if (!TeamRole) {
      return interaction.followUp({
        embeds: [
          warningEmbed(
            `The role <@&${teamRole.id}> is not associated with any team in the database.`
          ),
        ],
        ephemeral: true,
      });
    }

    const playerCount = playersOnTeam.length;

    if (playerCount === 0) {
      return interaction.followUp({
        embeds: [
          warningEmbed(`There are no players on the team <@&${teamRole.id}>.`),
        ],
        ephemeral: true,
      });
    }

    try {
      for (const player of playersOnTeam) {
        console.log(player.id);
        await player.roles.remove(GeneralManagerRole);
        await player.roles.remove(HeadCoachRole);
        await player.roles.remove(teamRole);
        await player.roles.add(FreeAgentRole);
        const playerData = await getPlayerData(player.id);
        const coachRoles = ["General Manager", "Head Coach"];
        let roleStatus = false;

        for (const role of coachRoles) {
          const hasRole = await GroupManager.verifyUserRole(
            playerData.robloxId,
            role
          );
          if (hasRole) {
            roleStatus = true;
            await GroupManager.updateRoleProcess(
              playerData.robloxId,
              "League Player"
            );
          }
        }
      }
      const confirmEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Team Disbanded", iconURL: `${emojipng}` })
        .setDescription(
          `You have successfully disbanded ${interaction.guild.emojis.cache.get(
            teamEmoji
          )} <@&${teamRole.id}>`
        )
        .addFields({
          name: "Transaction Details",
          value: `[View Transaction](w)`,
        })
        .setFooter({
          text: `Disbaned by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      const successEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setAuthor({ name: "Team Disbanded", iconURL: `${emojipng}` })
        .setDescription(
          `The ${interaction.guild.emojis.cache.get(teamEmoji)} <@&${
            teamRole.id
          }> have been disbanded`
        )
        .setFooter({
          text: `Disbanded by ${user.user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      const sentMessage = await channelToSend.send({ embeds: [successEmbed] });
      const messageURL = `https://discord.com/channels/${interaction.guild.id}/${channelToSend.id}/${sentMessage.id}`;

      confirmEmbed.setFields({
        name: "Transaction Details",
        value: `[View Transaction](${messageURL})`,
      });

      await interaction.followUp({ embeds: [confirmEmbed], ephemeral: true });
    } catch (error) {
      console.error(error);
      return interaction.followUp({
        content: "There was an error while trying to disband the team.",
        ephemeral: true,
      });
    }
  },
};
