const GroupManager = (() => {
  const groupId = 34502560;
  const apiKey =
    "SRC/3SNthkWJcF5SXEqZkoTPp9Cj/agI9owT1epVHR5mupelZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaVlYTmxRWEJwUzJWNUlqb2lVMUpETHpOVFRuUm9hMWRLWTBZMVUxaEZjVnByYjFSUWNEbERhaTloWjBrNWIzZFVNV1Z3VmtoU05XMTFjR1ZzSWl3aWIzZHVaWEpKWkNJNklqYzROamN3TmprME1ETWlMQ0poZFdRaU9pSlNiMkpzYjNoSmJuUmxjbTVoYkNJc0ltbHpjeUk2SWtOc2IzVmtRWFYwYUdWdWRHbGpZWFJwYjI1VFpYSjJhV05sSWl3aVpYaHdJam94TnpNM01EVTBNemczTENKcFlYUWlPakUzTXpjd05UQTNPRGNzSW01aVppSTZNVGN6TnpBMU1EYzROMzAuZ0tQRFF1RHZqR2Y0R2JQQ0xMZnVtU3A3NFNiNzlLRlVDNFdMWTZsdVRhYWQ2WHVyQUZ5SFpXaTNFUzlOblpyOHpGVXAzRUNaTi0wNk01dk94NEN6Uk1DSHdsRGpkb2c2MHJKVVVlVjlKem1GM1lULVZwUGZXTUUzcWtFU2xxcHI0aFFjREZGa3Z2RXgxaGRRVlhpYzE1YXNoVEpjYks5clFvQW5uNVhiWV82czFNTFAzRm1JRUFndnZhaF9LM1J2S1BDNVNrbjJsNXBPMERWbmVaQTB2LV9XYXV0WFplSjgyZ3o5S0IxbmRfOU14bTJpR1N2d09xbVA3RHIyUzR4ZFhKVnRfQWhQMDVKNHZjVFBROFRQeXcwcmxGbFhBdW51QnZZVXVqMFBSV0lBSWVZRVZiNFpoenZndGRiZE9JQkRSdFFUb0ZucTNvS1NKRWZrdHluZVpn";

  async function getGroupRoleId(targetRole) {
    const response = await fetch(
      `https://apis.roblox.com/cloud/v2/groups/${groupId}/roles?maxPageSize=20`,
      {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    const data = await response.json();

    for (let role of data.groupRoles) {
      if (role.displayName === targetRole) {
        return Number(role.id);
      }
    }

    throw new Error(`Role '${targetRole}' not found in the group.`);
  }

  async function getUserMembershipId(targetUserId) {
    let pageToken = "";

    do {
      const response = await fetch(
        `https://apis.roblox.com/cloud/v2/groups/${groupId}/memberships?maxPageSize=50${
          pageToken ? `&pageToken=${pageToken}` : ""
        }`,
        {
          method: "GET",
          headers: {
            "x-api-key": apiKey,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      const data = await response.json();

      for (let membership of data.groupMemberships) {
        if (membership.user === `users/${targetUserId}`) {
          const membershipId = membership.path.split("/").pop();
          return membershipId;
        }
      }

      pageToken = data.nextPageToken || "";
    } while (pageToken);

    throw new Error(
      `User ID '${targetUserId}' not found in group memberships.`
    );
  }

  async function verifyUserRole(userId, targetRoleName) {
    let pageToken = "";

    do {
      const response = await fetch(
        `https://apis.roblox.com/cloud/v2/groups/${groupId}/memberships?maxPageSize=50${
          pageToken ? `&pageToken=${pageToken}` : ""
        }`,
        {
          method: "GET",
          headers: {
            "x-api-key": apiKey,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      const data = await response.json();

      for (let membership of data.groupMemberships) {
        if (membership.user === `users/${userId}`) {
          // Fetch role details based on the role path
          const roleResponse = await fetch(
            `https://apis.roblox.com/cloud/v2/${membership.role}`,
            {
              method: "GET",
              headers: {
                "x-api-key": apiKey,
              },
            }
          );

          if (!roleResponse.ok) {
            const error = await roleResponse.json();
            throw new Error(error.message);
          }

          const roleData = await roleResponse.json();

          // Compare the role display name with the targetRoleName
          if (
            roleData.displayName.trim().toLowerCase() ===
            targetRoleName.trim().toLowerCase()
          ) {
            return true;
          }
          return false;
        }
      }

      pageToken = data.nextPageToken || "";
    } while (pageToken);

    throw new Error(`User ID '${userId}' not found in group memberships.`);
  }

  async function updateUserRole(targetRoleId, targetMembershipId) {
    const response = await fetch(
      `https://apis.roblox.com/cloud/v2/groups/${groupId}/memberships/${targetMembershipId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          role: `groups/${groupId}/roles/${targetRoleId}`,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    console.log("User role updated successfully.");
  }

  async function updateRoleProcess(userId, roleName) {
    try {
      const roleId = await getGroupRoleId(roleName);
      const membershipId = await getUserMembershipId(userId);
      await updateUserRole(roleId, membershipId);
    } catch (error) {
      console.error("Error updating role:", error.message);
    }
  }

  return {
    getGroupRoleId,
    getUserMembershipId,
    updateUserRole,
    updateRoleProcess,
    verifyUserRole,
  };
})();

module.exports = GroupManager;
