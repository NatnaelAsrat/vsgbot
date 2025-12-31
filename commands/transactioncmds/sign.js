const {
  SlashCommandBuilder,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
} = require("discord.js");
const {
  GeneralManagerRoleID,
  HeadCoachRoleID,
  freeAgentRoleID,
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

const freeAgentStatus = {};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sign")
    .setDescription("Offer to sign a player to your team role.")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The player to offer the role")
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    await interaction.guild.members.fetch();

    const user = interaction.member;
    const player = interaction.options.getUser("player");
    const member = interaction.guild.members.cache.get(player.id);
    const playerData = await getPlayerData(player.id);

    const freeAgentRole = interaction.guild.roles.cache.get(freeAgentRoleID);

    // Fetch the user's team from the database
    const userTeamRole = await Teams.findOne({
      where: { role: { [Op.in]: user.roles.cache.map((role) => role.id) } },
    });

    if (
      !user.roles.cache.has(GeneralManagerRoleID) &&
      !user.roles.cache.has(HeadCoachRoleID)
    ) {
      return interaction.followUp({
        embeds: [warningEmbed("You do not have permission to sign players.")],
        ephemeral: true,
      });
    }

    if (!userTeamRole) {
      return interaction.followUp({
        embeds: [
          warningEmbed(
            "You are either a free agent or your team is not set up in the database."
          ),
        ],
        ephemeral: true,
      });
    }

    const teamColor = interaction.guild.roles.cache.get(
      userTeamRole.role
    ).color;
    const teamEmoji = userTeamRole.emoji;
    const teamEmojiName = interaction.guild.emojis.cache.get(teamEmoji);
    const emojipng = `https://cdn.discordapp.com/emojis/${teamEmoji}.png`;

    const channelToSend = await interaction.guild.channels.fetch(
      TransactionsChannel
    );

    const teamMembers = interaction.guild.members.cache.filter((guildMember) =>
      guildMember.roles.cache.has(userTeamRole.role)
    );

    const usernameCount = teamMembers.size;
    const maxPlayers = 20;

    if (usernameCount >= maxPlayers) {
      const playerCount = usernameCount - maxPlayers;
      return interaction.followUp({
        embeds: [
          warningEmbed(
            `${teamEmojiName} <@&$${
              userTeamRole.role
            }> have reached max players. Release ${playerCount + 1} more ${
              playerCount === 0 ? "player" : "players"
            }.`
          ),
        ],
        ephemeral: true,
      });
    }

    if (!member) {
      return interaction.followUp({
        embeds: [warningEmbed(`<@${player.id}> not found in the server.`)],
        ephemeral: true,
      });
    }

    if (!member.roles.cache.has(freeAgentRoleID)) {
      return interaction.followUp({
        embeds: [
          warningEmbed(
            `<@${player.id}> is not a Free Agent and cannot be signed.`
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
      const hasRole = await GroupManager.verifyUserRole(
        playerData.robloxId,
        "League Player"
      );
      if (!hasRole) {
        return interaction.followUp({
          embeds: [
            warningEmbed(
              `<@${player.id}> does not have the required Roblox role: League Player.`
            ),
          ],
          ephemeral: true,
        });
      }

      freeAgentStatus[player.id] = true;

      const offerEmbed = new EmbedBuilder()
        .setColor(teamColor)
        .setTitle("Contract Offer")
        .setDescription(
          `**${
            interaction.guild.roles.cache.get(userTeamRole.role).name
          }** have offered you a contract. Please accept or decline this contract.`
        )
        .setFooter({
          text: `Signed by ${user.displayName}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp();

      const acceptButton = new ButtonBuilder()
        .setCustomId("accept_offer")
        .setLabel("Accept")
        .setStyle(ButtonStyle.Success);

      const declineButton = new ButtonBuilder()
        .setCustomId("decline_offer")
        .setLabel("Decline")
        .setStyle(ButtonStyle.Danger);

      const row = new ActionRowBuilder().addComponents(
        acceptButton,
        declineButton
      );

      const dmMessage = await member.send({
        embeds: [offerEmbed],
        components: [row],
      });
      await interaction.followUp({
        content: `Offer sent to <@${player.id}>!`,
        ephemeral: true,
      });

      const filter = (i) => i.user.id === player.id;
      const collector = dmMessage.createMessageComponentCollector({
        filter,
        time: 300000,
      });

      collector.on("collect", async (i) => {
        if (i.customId === "accept_offer") {
          if (!freeAgentStatus[player.id]) {
            await i.update({
              content: "You are already signed to a team!",
              components: [],
            });
            return;
          }

          await member.roles.add(userTeamRole.role);
          if (freeAgentRole) await member.roles.remove(freeAgentRole);

          freeAgentStatus[player.id] = false;

          await i.update({
            content: "You have accepted the offer!",
            components: [],
          });

          const confirmEmbed = new EmbedBuilder()
            .setColor(teamColor)
            .setAuthor({ name: "Offer Accepted", iconURL: `${emojipng}` })
            .setDescription(
              `You have successfully signed \`${member.user.username}\` <@${player.id}> to the ${teamEmojiName} <@&${userTeamRole.role}>`
            )
            .addFields({
              name: "Transaction Details",
              value: `[View Transaction](w)`,
            })
            .setFooter({
              text: `Signed by ${user.user.username}`,
              iconURL: user.displayAvatarURL(),
            })
            .setTimestamp();

          const successEmbed = new EmbedBuilder()
            .setThumbnail(avatarurl)
            .setColor(teamColor)
            .setAuthor({ name: "Offer Accepted", iconURL: `${emojipng}` })
            .setDescription(
              `\`${member.user.username}\` has been signed to the ${teamEmojiName} <@&${userTeamRole.role}>`
            )
            .addFields({
              name: "Roblox",
              value: `[${dataR.name}](${robloxProfileLink})`,
              inline: true,
            })
            .setFooter({
              text: `Signed by ${user.user.username}`,
              iconURL: user.displayAvatarURL(),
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

          await interaction.followUp({
            embeds: [confirmEmbed],
            ephemeral: true,
          });
        } else if (i.customId === "decline_offer") {
          await i.update({
            content: `You have declined the offer from the **${
              interaction.guild.roles.cache.get(userTeamRole.role).name
            }**.`,
            components: [],
          });
          await interaction.followUp(
            `<@${player.id}> has declined the offer from the ${teamEmojiName} <@&${userTeamRole.role}>.`
          );
        }
        collector.stop();
      });

      collector.on("end", async (collected) => {
        if (collected.size === 0) {
          await interaction.editReply({
            content: `<@${player.id}> did not respond in time.`,
            ephemeral: true,
          });
        }
      });
    } catch (error) {
      console.error(error);
      return interaction.followUp({
        embeds: [errorEmbed(`The bot could not send a DM to <@${player.id}>.`)],
        ephemeral: true,
      });
    }
  },
};
