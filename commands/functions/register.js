const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const Players = require("../../models/vsgplayers");
const { guildId } = require("../../config/config.json");
const { RegisterEmbed } = require("../../config/embed.json");
const { successEmbed, warningEmbed, errorEmbed } = require("./embeds");
const {
  freeAgentRoleID,
  leagueMembershipRoleID,
} = require("../constants/constants");
const GroupManager = require("./groupManager");

let defaultDemands = 3;
let defaultValue = 500;

async function sendRegisterEmbed(channel) {
  try {
    const messages = await channel.messages.fetch({ limit: 100 });
    await channel.bulkDelete(messages, true);
  } catch (error) {
    console.error("Error clearing previous messages:", error);
  }
  const registerButton = new ButtonBuilder()
    .setCustomId("register")
    .setLabel("Register")
    .setStyle(ButtonStyle.Success);

  const updateButton = new ButtonBuilder()
    .setCustomId("update_registration")
    .setLabel("Update Registration")
    .setStyle(ButtonStyle.Secondary);

  const row = new ActionRowBuilder().addComponents(
    registerButton,
    updateButton
  );

  await channel.send({ embeds: [RegisterEmbed], components: [row] });

  messageSent = true;
}

async function logToChannel(client, embed, discordId) {
  const registerlogsID = "1332802765549994024";
  const logChannel = await client.channels.fetch(registerlogsID);
  console.log("Channel object:", logChannel);
  if (logChannel && logChannel.isTextBased()) {
    await logChannel.send({ content: `<@${discordId}>`, embeds: [embed] });
  }
}

async function fetchRobloxData(discordId) {
  const robloxResponse = await fetch(
    `https://api.blox.link/v4/public/guilds/${guildId}/discord-to-roblox/${discordId}`,
    {
      headers: { Authorization: "df1687c0-ee4a-4c5d-aa7d-0e60bad20867" },
    }
  );

  if (!robloxResponse.ok) {
    const errorData = await robloxResponse.json();
    throw new Error(errorData.error || "Could not fetch Roblox ID.");
  }

  const robloxData = await robloxResponse.json();
  const robloxID = robloxData.robloxID;

  if (!robloxID) {
    throw new Error("Roblox ID not found.");
  }

  try {
    const userResponse = await fetch(
      `https://apis.roblox.com/cloud/v2/users/${robloxID}`,
      {
        headers: {
          "x-api-key":
            "SRC/3SNthkWJcF5SXEqZkoTPp9Cj/agI9owT1epVHR5mupelZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaVlYTmxRWEJwUzJWNUlqb2lVMUpETHpOVFRuUm9hMWRLWTBZMVUxaEZjVnByYjFSUWNEbERhaTloWjBrNWIzZFVNV1Z3VmtoU05XMTFjR1ZzSWl3aWIzZHVaWEpKWkNJNklqYzROamN3TmprME1ETWlMQ0poZFdRaU9pSlNiMkpzYjNoSmJuUmxjbTVoYkNJc0ltbHpjeUk2SWtOc2IzVmtRWFYwYUdWdWRHbGpZWFJwYjI1VFpYSjJhV05sSWl3aVpYaHdJam94TnpNM01EVTBNemczTENKcFlYUWlPakUzTXpjd05UQTNPRGNzSW01aVppSTZNVGN6TnpBMU1EYzROMzAuZ0tQRFF1RHZqR2Y0R2JQQ0xMZnVtU3A3NFNiNzlLRlVDNFdMWTZsdVRhYWQ2WHVyQUZ5SFpXaTNFUzlOblpyOHpGVXAzRUNaTi0wNk01dk94NEN6Uk1DSHdsRGpkb2c2MHJKVVVlVjlKem1GM1lULVZwUGZXTUUzcWtFU2xxcHI0aFFjREZGa3Z2RXgxaGRRVlhpYzE1YXNoVEpjYks5clFvQW5uNVhiWV82czFNTFAzRm1JRUFndnZhaF9LM1J2S1BDNVNrbjJsNXBPMERWbmVaQTB2LV9XYXV0WFplSjgyZ3o5S0IxbmRfOU14bTJpR1N2d09xbVA3RHIyUzR4ZFhKVnRfQWhQMDVKNHZjVFBROFRQeXcwcmxGbFhBdW51QnZZVXVqMFBSV0lBSWVZRVZiNFpoenZndGRiZE9JQkRSdFFUb0ZucTNvS1NKRWZrdHluZVpn",
        },
      }
    );

    if (!userResponse.ok) {
      const errorData = await userResponse.text();
      throw new Error(`Could not fetch Roblox user data: ${errorData}`);
    }

    const userData = await userResponse.json();

    // Log the entire response for debugging
    console.log(
      "Roblox Cloud API Response:",
      JSON.stringify(userData, null, 2)
    );

    const {
      id: fetchedRobloxID,
      name: robloxUsername,
      premium,
      idVerified,
      createTime: creationDate,
    } = userData;

    // Fetch Roblox avatar
    const avatarResponse = await fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${fetchedRobloxID}&size=420x420&format=Png&isCircular=false`
    );

    if (!avatarResponse.ok) {
      throw new Error("Could not fetch Roblox avatar.");
    }

    const avatarData = await avatarResponse.json();
    const avatarUrl = avatarData.data[0]?.imageUrl || null;

    return {
      robloxID: fetchedRobloxID,
      robloxUsername,
      premium,
      idVerified,
      creationDate,
      avatarUrl,
    };
  } catch (error) {
    console.error("Error fetching Roblox user data:", error.message);
    throw error;
  }
}

async function checkGroupMembership(robloxID, groupId) {
  const url = `https://apis.roblox.com/cloud/v2/groups/${groupId}/memberships?filter=user=='users/${robloxID}'`;

  const options = {
    headers: {
      "x-api-key":
        "SRC/3SNthkWJcF5SXEqZkoTPp9Cj/agI9owT1epVHR5mupelZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaVlYTmxRWEJwUzJWNUlqb2lVMUpETHpOVFRuUm9hMWRLWTBZMVUxaEZjVnByYjFSUWNEbERhaTloWjBrNWIzZFVNV1Z3VmtoU05XMTFjR1ZzSWl3aWIzZHVaWEpKWkNJNklqYzROamN3TmprME1ETWlMQ0poZFdRaU9pSlNiMkpzYjNoSmJuUmxjbTVoYkNJc0ltbHpjeUk2SWtOc2IzVmtRWFYwYUdWdWRHbGpZWFJwYjI1VFpYSjJhV05sSWl3aVpYaHdJam94TnpNM01EVTBNemczTENKcFlYUWlPakUzTXpjd05UQTNPRGNzSW01aVppSTZNVGN6TnpBMU1EYzROMzAuZ0tQRFF1RHZqR2Y0R2JQQ0xMZnVtU3A3NFNiNzlLRlVDNFdMWTZsdVRhYWQ2WHVyQUZ5SFpXaTNFUzlOblpyOHpGVXAzRUNaTi0wNk01dk94NEN6Uk1DSHdsRGpkb2c2MHJKVVVlVjlKem1GM1lULVZwUGZXTUUzcWtFU2xxcHI0aFFjREZGa3Z2RXgxaGRRVlhpYzE1YXNoVEpjYks5clFvQW5uNVhiWV82czFNTFAzRm1JRUFndnZhaF9LM1J2S1BDNVNrbjJsNXBPMERWbmVaQTB2LV9XYXV0WFplSjgyZ3o5S0IxbmRfOU14bTJpR1N2d09xbVA3RHIyUzR4ZFhKVnRfQWhQMDVKNHZjVFBROFRQeXcwcmxGbFhBdW51QnZZVXVqMFBSV0lBSWVZRVZiNFpoenZndGRiZE9JQkRSdFFUb0ZucTNvS1NKRWZrdHluZVpn",
    },
  };

  try {
    console.log("Verifying group membership for user:", robloxID);
    console.log("Request URL:", url);

    const response = await fetch(url, options);

    console.log("Response Status:", response.status);

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Response Body:", errorBody);
      throw new Error(`Failed with status ${response.status}: ${errorBody}`);
    }

    const membershipData = await response.json();
    console.log("Membership Data:", JSON.stringify(membershipData, null, 2));

    const isInGroup = membershipData.groupMemberships?.some(
      (entry) =>
        entry.role.startsWith(`groups/${groupId}/roles`) &&
        entry.user === `users/${robloxID}`
    );

    console.log(`Is user in group? ${isInGroup}`);
    return isInGroup || false;
  } catch (error) {
    console.error("Error checking membership:", error.message);
    throw error;
  }
}
async function RegisterButtonClick(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const discordId = interaction.user.id;
  const groupId = "34502560"; // Replace with your group ID
  const groupLink = `https://www.roblox.com/groups/${groupId}/join`;

  try {
    const existingPlayer = await Players.findOne({ where: { discordId } });

    if (existingPlayer) {
      const existingPlayerUsername = await fetchRobloxUsername(
        existingPlayer.robloxId
      );

      return await interaction.editReply({
        embeds: [
          warningEmbed(
            `You already have a profile <@${discordId}> (${existingPlayerUsername}).`
          ),
        ],
      });
    }

    // Fetch Roblox data (ID, username, premium status, etc.)
    const {
      robloxID,
      robloxUsername,
      premium,
      idVerified,
      creationDate,
      avatarUrl,
    } = await fetchRobloxData(discordId);

    const robloxProfileLink = `https://www.roblox.com/users/${robloxID}/profile`;

    // Check if the Roblox ID already exists in the database
    const existingRobloxId = await Players.findOne({
      where: { robloxId: robloxID },
    });

    if (existingRobloxId) {
      const existingDiscordId = existingRobloxId.discordId;
      const existingPlayerUsername = await fetchRobloxUsername(
        existingRobloxId.robloxId
      );
      const existingUser = await interaction.guild.members.fetch(
        existingDiscordId
      );

      return await interaction.editReply({
        embeds: [
          errorEmbed(
            `The Roblox ID **${robloxID}** (${existingPlayerUsername}) is already associated with <@${existingDiscordId}> (${existingUser.user.tag}).`
          ),
        ],
      });
    }

    // Check group membership
    const isInGroup = await checkGroupMembership(robloxID, groupId);

    if (!isInGroup) {
      return await interaction.editReply({
        embeds: [
          warningEmbed(
            `You must join [VSG Ro-Sports](${groupLink}) to register and create a profile.`
          ),
        ],
      });
    }

    // Create a new profile in the database
    await Players.create({
      discordId,
      robloxId: robloxID,
      demands: defaultDemands,
      value: defaultValue,
      status: "active",
      leftAt: null,
      suspendedGames: null,
    });

    const member = await interaction.guild.members.fetch(discordId);

    if (member) {
      await member.roles.add([freeAgentRoleID, leagueMembershipRoleID]);
    }

    const roleName = "League Player";
    let roleAssignmentStatus = "Successful";

    try {
      const fanRoleStatus = await GroupManager.verifyUserRole(robloxID, "Fan");
      if (fanRoleStatus) {
        await GroupManager.updateRoleProcess(robloxID, roleName);
      }
    } catch (error) {
      console.error(`Failed to assign role '${roleName}':`, error.message);
      roleAssignmentStatus = `Failed: ${error.message}`;
    }

    const logEmbed = new EmbedBuilder()
      .setTitle("New Registration")
      .setDescription(`User <@${discordId}> has registered.`)
      .addFields(
        { name: "Roblox ID", value: robloxID, inline: true },
        { name: "Roblox Username", value: robloxUsername, inline: true },
        { name: "ID Verified", value: idVerified ? "Yes" : "No", inline: true },
        {
          name: "Account Created",
          value: new Date(creationDate).toLocaleDateString(),
          inline: true,
        },
        {
          name: "Premium Status",
          value: premium ? "Active" : "Inactive",
          inline: true,
        }
      )
      .setThumbnail(avatarUrl)
      .setColor(0x0074d3)
      .setTimestamp();

    await logToChannel(interaction.client, logEmbed, discordId);

    return await interaction.editReply({
      embeds: [
        successEmbed(
          `Profile created for <@${discordId}>:\n\n**Roblox ID:** ${robloxID}\n**Roblox Username:** [${robloxUsername}](${robloxProfileLink})\n\n**Roblox Roles:** ${roleName} (${roleAssignmentStatus})\n**Discord Roles:** Free Agent, League Membership`
        ),
      ],
    });
  } catch (error) {
    console.error("Error creating player profile:", error.message);
    await interaction.editReply({
      embeds: [
        errorEmbed(
          `There was an error creating your profile: ${error.message}`
        ),
      ],
    });
  }
}
// Fetch Roblox username based on the ID
async function fetchRobloxUsername(robloxID) {
  const userResponse = await fetch(
    `https://users.roblox.com/v1/users/${robloxID}`
  );

  if (!userResponse.ok) {
    console.error(`Error fetching Roblox username for ID ${robloxID}`);
    return "Unknown Username";
  }

  const userData = await userResponse.json();
  return userData.name || "Unknown Username";
}

async function UpdateRegistrationButtonClick(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const discordId = interaction.user.id;
  const groupId = "34502560"; // Replace with your group ID
  const groupLink = `https://www.roblox.com/groups/${groupId}/join`;

  try {
    // Check if the user already has a registered profile
    const existingPlayer = await Players.findOne({ where: { discordId } });

    if (!existingPlayer) {
      return await interaction.editReply({
        embeds: [
          warningEmbed(
            `Please register a profile first by clicking the **Register** button.`
          ),
        ],
      });
    }

    // Fetch Roblox data for the user
    const {
      robloxID,
      robloxUsername,
      premium,
      idVerified,
      creationDate,
      avatarUrl,
    } = await fetchRobloxData(discordId);

    const robloxProfileLink = `https://www.roblox.com/users/${robloxID}/profile`;

    // Check group membership
    console.log("Verifying group membership for user:", robloxID);
    const isInGroup = await checkGroupMembership(robloxID, groupId);

    if (!isInGroup) {
      const existingPlayerUsername = await fetchRobloxUsername(
        existingPlayer.robloxId
      );

      return await interaction.editReply({
        embeds: [
          warningEmbed(
            `Failed to update registration to [${robloxUsername}](${robloxProfileLink}).\n You are not in [VSG Ro-Sports](${groupLink}).\n\nYour current account remains unchanged:\n\n**Roblox ID:** ${existingPlayer.robloxId}\n**Roblox Username:** [${existingPlayerUsername}](https://www.roblox.com/users/${existingPlayer.robloxId}/profile)`
          ),
        ],
      });
    }

    // Update the existing player with the new Roblox ID
    await Players.update({ robloxId: robloxID }, { where: { discordId } });

    const fanRoleName = "Fan";
    let fanRoleAssignmentStatus = "Successful";
    try {
      console.log(
        `Assigning role '${fanRoleName}' to Roblox ID ${existingPlayer.robloxId}`
      );
      await GroupManager.updateRoleProcess(
        existingPlayer.robloxId,
        fanRoleName
      );
    } catch (error) {
      console.error(`Failed to assign role '${fanRoleName}':`, error.message);
      fanRoleAssignmentStatus = `Failed: ${error.message}`;
      await interaction.channel.send({
        embeds: [
          roleAssignmentErrorEmbed(
            existingPlayer.robloxId,
            fanRoleName,
            error.message
          ),
        ],
      });
    }

    console.log(
      `Fan Role Assignment Status for ${existingPlayer.robloxId}: ${fanRoleAssignmentStatus}`
    );

    // Assign the "League Player" role to the new account
    const playerRoleName = "League Player";
    let playerRoleAssignmentStatus = "Successful";
    try {
      console.log(
        `Assigning role '${playerRoleName}' to Roblox ID ${robloxID}`
      );
      const fanRoleStatus = await GroupManager.verifyUserRole(robloxID, "Fan");
      if (fanRoleStatus) {
        await GroupManager.updateRoleProcess(robloxID, playerRoleName);
        const member = await interaction.guild.members.fetch(discordId);
        if (member) {
          await member.roles.add([freeAgentRoleID, leagueMembershipRoleID]);
        }
      }
    } catch (error) {
      console.error(
        `Failed to assign role '${playerRoleName}':`,
        error.message
      );
      playerRoleAssignmentStatus = `Failed: ${error.message}`;
      await interaction.channel.send({
        embeds: [
          roleAssignmentErrorEmbed(
            robloxUsername,
            playerRoleName,
            error.message
          ),
        ],
      });
    }

    console.log(
      `Player Role Assignment Status for ${robloxID}: ${playerRoleAssignmentStatus}`
    );

    // Log the update
    const logEmbed = new EmbedBuilder()
      .setTitle("Profile Updated")
      .setDescription(`User <@${discordId}> has updated their profile.`)
      .addFields(
        { name: "Roblox ID", value: robloxID, inline: true },
        { name: "Roblox Username", value: robloxUsername, inline: true },
        { name: "ID Verified", value: idVerified ? "Yes" : "No", inline: true },
        {
          name: "Account Created",
          value: new Date(creationDate).toLocaleDateString(),
          inline: true,
        },
        {
          name: "Premium Status",
          value: premium ? "Active" : "Inactive",
          inline: true,
        },
        {
          name: "Role Assignment Status",
          value: playerRoleAssignmentStatus,
          inline: false,
        }
      )
      .setThumbnail(avatarUrl)
      .setColor(0xffffff)
      .setTimestamp();

    await logToChannel(interaction.client, logEmbed, discordId);

    await interaction.editReply({
      embeds: [
        successEmbed(
          `Your profile has been successfully updated:\n\n**Roblox ID:** ${robloxID}\n**Roblox Username:** [${robloxUsername}](${robloxProfileLink})`
        ),
      ],
    });
  } catch (error) {
    console.error("Error updating registration:", error.message);
    await interaction.editReply({
      embeds: [
        errorEmbed(
          `There was an error updating your profile: ${error.message}`
        ),
      ],
    });
  }
}

module.exports = {
  sendRegisterEmbed,
  RegisterButtonClick,
  UpdateRegistrationButtonClick,
};
