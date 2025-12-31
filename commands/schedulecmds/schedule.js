const {
  SlashCommandBuilder,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
  GuildScheduledEventPrivacyLevel,
  GuildScheduledEventEntityType,
} = require("discord.js");
const {
  ScheduleManagerRoleID,
  StreamerRoleID,
  RefereeRoleID,
  ScheduleChannelID,
} = require("../constants/constants");
const { errorEmbed, warningEmbed } = require("../functions/embeds");

const Teams = require("../../models/teams");
const Events = require("../../models/events");

const moment = require("moment-timezone");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("schedule")
    .setDescription("Schedules a game between two teams.")
    .addRoleOption((option) =>
      option
        .setName("team1")
        .setDescription("The first team role to assign.")
        .setRequired(true)
    )
    .addRoleOption((option) =>
      option
        .setName("team2")
        .setDescription("The second team role to assign.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("date")
        .setDescription("Start date of the event (MM/DD/YYYY)")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("time")
        .setDescription("Start time of the event (e.g., 3:00 PM) in EST.")
        .setRequired(true)
    ),

  async execute(interaction) {
    const team1Role = interaction.options.getRole("team1");
    const team2Role = interaction.options.getRole("team2");
    const date = interaction.options.getString("date");
    const time = interaction.options.getString("time");
    const datetimeString = `${date} ${time}`;

    const user = interaction.member;

    const Team1Role = await Teams.findOne({ where: { role: team1Role.id } });
    const Team2Role = await Teams.findOne({ where: { role: team2Role.id } });

    // Check if the user has the Schedule Manager role
    if (!user.roles.cache.has(ScheduleManagerRoleID)) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            `You need the <@&${ScheduleManagerRoleID}> role to schedule games.`
          ),
        ],
        ephemeral: true,
      });
    }

    // Validate team roles
    if (!Team1Role || !Team2Role) {
      let errorMessage = "";
      if (!Team1Role && !Team2Role) {
        errorMessage = `Neither <@&${team1Role.id}> nor <@&${team2Role.id}> is a valid team role.`;
      } else if (!Team1Role) {
        errorMessage = `<@&${team1Role.id}> is not a valid team role.`;
      } else {
        errorMessage = `<@&${team2Role.id}> is not a valid team role.`;
      }
      return interaction.reply({
        embeds: [warningEmbed(errorMessage)],
        ephemeral: true,
      });
    }

    // Parse date and time
    const startTimeEST = moment.tz(
      datetimeString,
      "MM/DD/YYYY h:mm A",
      "America/New_York"
    );
    if (!startTimeEST.isValid()) {
      return interaction.reply({
        embeds: [
          warningEmbed(
            "Invalid date or time format. Please ensure the date is MM/DD/YYYY and time is in h:mm A format."
          ),
        ],
        ephemeral: true,
      });
    }
    const endTimeEST = moment(startTimeEST).add(1, "hours");

    try {
      // Create the scheduled event
      const event = await interaction.guild.scheduledEvents.create({
        name: `${team1Role.name} vs ${team2Role.name}`,
        scheduledStartTime: startTimeEST.toDate(),
        scheduledEndTime: endTimeEST.toDate(),
        privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
        entityType: GuildScheduledEventEntityType.External,
        description: `Scheduled by ${user}`,
        entityMetadata: { location: "Football Showdown" },
        reason: "Creating a scheduled game event",
      });

      const channelToSend = await interaction.guild.channels.fetch(
        ScheduleChannelID
      );

      // Create the embed message
      const embed = new EmbedBuilder()
        .setColor(0x0074d3)
        .setTitle("Scheduled Game")
        .setDescription(
          `A game has been scheduled between <@&${team1Role.id}> and <@&${
            team2Role.id
          }> for ${startTimeEST.format("MMMM Do YYYY [at] h:mm A")} EST.`
        )
        .addFields({
          name: "Event Details",
          value: `[Click to view the event](${event.url})`,
        })
        .setTimestamp()
        .setFooter({
          text: `Scheduled by ${user.user.tag}`,
          iconURL: user.user.displayAvatarURL(),
        });

      // Create action buttons
      const refButton = new ButtonBuilder()
        .setCustomId("claim_referee")
        .setLabel("Claim Referee")
        .setStyle(ButtonStyle.Success);

      const streamerButton = new ButtonBuilder()
        .setCustomId("claim_streamer")
        .setLabel("Claim Streamer")
        .setStyle(ButtonStyle.Success);

      const unclaimButton = new ButtonBuilder()
        .setCustomId("unclaim_role")
        .setLabel("Unclaim Role")
        .setStyle(ButtonStyle.Danger);

      const row = new ActionRowBuilder().addComponents(
        refButton,
        streamerButton,
        unclaimButton
      );

      const scheduleMessage = await channelToSend.send({
        embeds: [embed],
        components: [row],
      });

      // Save the event to the database
      await Events.create({
        eventId: event.id,
        displayId: scheduleMessage.id,
        referee: "None",
        streamer: "None",
        addedby: user.id,
      });

      // Set up the collector
      const collector = scheduleMessage.createMessageComponentCollector({
        componentType: "BUTTON",
        time: 86400000,
      }); // 24 hours

      collector.on("collect", async (i) => {
        const member = i.member;
        const eventData = await Events.findOne({
          where: { displayId: scheduleMessage.id },
        });

        if (i.customId === "claim_referee") {
          if (member.roles.cache.has(RefereeRoleID)) {
            if (eventData.referee === "None") {
              await Events.update(
                { referee: i.user.id },
                { where: { displayId: scheduleMessage.id } }
              );
              await i.reply({
                content:
                  "You have successfully claimed to be the Referee for this game.",
                ephemeral: true,
              });
            } else {
              await i.reply({
                content: `The Referee role has already been claimed by <@${eventData.referee}>.`,
                ephemeral: true,
              });
            }
          } else {
            await i.reply({
              content: `You do not have the <@&${RefereeRoleID}> role to claim this game.`,
              ephemeral: true,
            });
          }
        } else if (i.customId === "claim_streamer") {
          if (member.roles.cache.has(StreamerRoleID)) {
            if (eventData.streamer === "None") {
              await Events.update(
                { streamer: i.user.id },
                { where: { displayId: scheduleMessage.id } }
              );
              await i.reply({
                content:
                  "You have successfully claimed to be the Streamer for this game.",
                ephemeral: true,
              });
            } else {
              await i.reply({
                content: `The Streamer role has already been claimed by <@${eventData.streamer}>.`,
                ephemeral: true,
              });
            }
          } else {
            await i.reply({
              content: `You do not have the <@&${StreamerRoleID}> role to claim this game.`,
              ephemeral: true,
            });
          }
        } else if (i.customId === "unclaim_role") {
          let unclaimed = false;
          if (eventData.referee === i.user.id) {
            await Events.update(
              { referee: "None" },
              { where: { displayId: scheduleMessage.id } }
            );
            unclaimed = true;
          }
          if (eventData.streamer === i.user.id) {
            await Events.update(
              { streamer: "None" },
              { where: { displayId: scheduleMessage.id } }
            );
            unclaimed = true;
          }
          if (unclaimed) {
            await i.reply({
              content: "You have unclaimed your role(s).",
              ephemeral: true,
            });
          } else {
            await i.reply({
              content: "You have no claimed roles to unclaim.",
              ephemeral: true,
            });
          }
        }

        // Update the embed to reflect claimed roles
        const updatedEventData = await Events.findOne({
          where: { displayId: scheduleMessage.id },
        });
        const refereeUser =
          updatedEventData.referee !== "None"
            ? `<@${updatedEventData.referee}>`
            : "None";
        const streamerUser =
          updatedEventData.streamer !== "None"
            ? `<@${updatedEventData.streamer}>`
            : "None";

        embed.setFields(
          { name: "Referee", value: refereeUser, inline: true },
          { name: "Streamer", value: streamerUser, inline: true },
          {
            name: "Event Details",
            value: `[Click to view the event](${event.url})`,
          }
        );

        await scheduleMessage.edit({ embeds: [embed] });
      });

      // Confirmation message to the scheduler
      const confirmationEmbed = new EmbedBuilder()
        .setColor("#00ff00")
        .setTitle("Success")
        .setDescription(
          `The game between <@&${team1Role.id}> and <@&${
            team2Role.id
          }> has been scheduled for ${startTimeEST.format(
            "MMMM Do YYYY [at] h:mm A"
          )} EST.`
        )
        .addFields(
          {
            name: "Schedule Message",
            value: `[Click to view the schedule message](${scheduleMessage.url})`,
          },
          {
            name: "Event Details",
            value: `[Click to view the event](${event.url})`,
          }
        )
        .setTimestamp();

      return interaction.reply({
        embeds: [confirmationEmbed],
        ephemeral: true,
      });
    } catch (error) {
      console.error(error);
      return interaction.reply({
        embeds: [errorEmbed(`Error: ${error.message}`)],
        ephemeral: true,
      });
    }
  },
};
