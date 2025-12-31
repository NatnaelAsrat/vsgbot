const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const {
  LeaguePersonnelID,
  LogChannelID,
  BotAllAccess,
} = require("../constants/constants");
const { errorEmbed } = require("../functions/embeds");
const { execute } = require("./viewteams");
const { getPlayerData } = require("../functions/getPlayerData");
const Players = require("../../models/vsgplayers");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setdemands")
    .setDescription("Set # of demands for a player")
    .addUserOption((option) =>
      option
        .setName("player")
        .setDescription("The target player")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("number")
        .setDescription("Number of demands")
        .setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.member;
    const player = interaction.options.getUser("player");
    const demands = interaction.options.getInteger("number");
    const member =
      interaction.guild.members.cache.get(player.id) ||
      (await interaction.guild.members.fetch(player.id).catch(() => null));
    const playerData = await getPlayerData(player.id);
    const demandsDb = playerData.demands;

    const logsChannel = await interaction.guild.channels.fetch(LogChannelID);

    const validRoles =
      user.roles.cache.has(LeaguePersonnelID) ||
      user.roles.cache.has(BotAllAccess);
    if (!validRoles) {
      return interaction.reply({
        embeds: [
          warningEmbed("You have to be a League Personnel to run this command"),
        ],
        ephemeral: true,
      });
    }
    try {
      if (playerData) {
        playerData.demands = demands;
        playerData.save();
      } else {
        return interaction.reply({
          embeds: [errorEmbed("Player record not found in database")],
          ephemeral: true,
        });
      }
      const confirmEmbed = new EmbedBuilder()
        .setColor(0x0074d3)
        .setTitle("Changed Demands")
        .setDescription(
          `You have set the demands for <@${member.id}> (\`${member.user.username}\`) to ${demands}`
        )
        .setFooter({
          text: `Set by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const logEmbed = new EmbedBuilder()
        .setColor(0x0074d3)
        .setTitle("Changed Demands")
        .setDescription(
          `<@${user.id}> has set the demands for <@${member.id}> (\`${member.user.username}\`) to ${demands}`
        )
        .setFooter({
          text: `Set by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        })
        .setTimestamp();

      const sentMessage = await logsChannel.send({ embeds: [logEmbed] });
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
