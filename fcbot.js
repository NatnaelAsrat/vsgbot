const fs = require("fs");
const path = require("path");
const {
  Client,
  GatewayIntentBits,
  Collection,
  ActivityType,
} = require("discord.js");
const { token, guildId } = require("./config/config.json");

const { RegisterChannelID } = require("./commands/constants/constants");
const {
  sendRegisterEmbed,
  RegisterButtonClick,
  UpdateRegistrationButtonClick,
} = require("./commands/functions/register");

const Teams = require("./models/teams");
const Events = require("./models/events");
const Players = require("./models/vsgplayers");
const {
  handleUserLeave,
  handleMemberRejoin,
} = require("./commands/functions/moments");

// Create bot instance
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildScheduledEvents,
  ],
});

client.commands = new Collection();
const botStartTime = Date.now();

function getUptime() {
  const totalSeconds = Math.floor((Date.now() - botStartTime) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

const loadCommands = (directory) => {
  const files = fs.readdirSync(directory);
  for (const file of files) {
    const filePath = path.join(directory, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      loadCommands(filePath);
    } else if (file.endsWith(".js")) {
      const command = require(filePath);
      if (command.data && command.execute) {
        client.commands.set(command.data.name, command);
      }
    }
  }
};
const commandsPath = path.join(__dirname, "commands");
loadCommands(commandsPath);

client.once("ready", async () => {
  try {
    await Teams.sync();
    await Events.sync();
    await Players.sync();
    console.log(`Logged in as ${client.user.tag}`);

    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      await guild.commands.set(client.commands.map((cmd) => cmd.data));
      console.log("Slash commands registered!");
    }

    const channel = client.channels.cache.get(RegisterChannelID);
    if (channel) {
      await sendRegisterEmbed(channel);
    }

    setInterval(() => {
      const uptime = getUptime();
      client.user.setPresence({
        activities: [{ name: `VSG: ${uptime}`, type: ActivityType.Watching }],
        status: "online",
      });
    }, 1000);
  } catch (error) {
    console.error("Error syncing Teams model:", error);
  }
});

client.on("interactionCreate", async (interaction) => {
  if (interaction.isButton()) {
    if (interaction.customId === "register") {
      await RegisterButtonClick(interaction);
    } else if (interaction.customId === "update_registration") {
      await UpdateRegistrationButtonClick(interaction);
    }
  } else if (interaction.isCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await interaction.deferReply(); // Defer first to prevent expiration
      await command.execute(interaction);
    } catch (error) {
      console.error(error);
      await interaction.followUp({
        content: "There was an error executing that command!",
        ephemeral: true,
      });
    }
  }
});

// Handle member leave & rejoin
client.on("guildMemberRemove", async (member) => {
  await handleUserLeave(member);
});
client.on("guildMemberAdd", (member) => {
  handleMemberRejoin(member);
});

// Login bot
client.login(token);
