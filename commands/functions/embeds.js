const { EmbedBuilder } = require("discord.js");

function errorEmbed(displayString) {
  const embed = new EmbedBuilder()
    .setColor("#db2e05")
    .setTitle("Error")
    .setDescription(
      "An error occurred while attempting to execute this command."
    )
    .setTimestamp()
    .addFields({
      name: "Details",
      value: displayString,
    })
    .setThumbnail("https://i.ibb.co/KmCH9M3/Error.png");

  return embed;
}

function warningEmbed(displayString) {
  const embed = new EmbedBuilder()
    .setColor("#f0b132")
    .setTitle("Warning")
    .setDescription(
      "A warning occurred while attempting to execute this command."
    )
    .setTimestamp()
    .addFields({
      name: "Details",
      value: displayString,
    })
    .setThumbnail("https://i.ibb.co/nbjWpJq/Warning-1.png");

  return embed;
}

function successEmbed(displayString) {
  const embed = new EmbedBuilder()
    .setColor(0x0074d3)
    .setTitle("Success")
    .setDescription(displayString)
    .setTimestamp()
    .setThumbnail("https://i.ibb.co/6gZtkyf/Success.png");

  return embed;
}

function logEmbed(commandName, userName, additionalDetails) {
  const embed = new EmbedBuilder()
    .setColor("#808080")
    .setTitle("Log")
    .setDescription(`Command: \`${commandName}\`\nExecuted by: ${userName}`)
    .setTimestamp()
    .addFields({
      name: "Details",
      value: additionalDetails || "No additional details provided.",
    });

  return embed;
}

module.exports = { errorEmbed, warningEmbed, successEmbed, logEmbed };
