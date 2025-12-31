const RobloxUserAPI = (() => {
  const apiKey =
    "SRC/3SNthkWJcF5SXEqZkoTPp9Cj/agI9owT1epVHR5mupelZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaVlYTmxRWEJwUzJWNUlqb2lVMUpETHpOVFRuUm9hMWRLWTBZMVUxaEZjVnByYjFSUWNEbERhaTloWjBrNWIzZFVNV1Z3VmtoU05XMTFjR1ZzSWl3aWIzZHVaWEpKWkNJNklqYzROamN3TmprME1ETWlMQ0poZFdRaU9pSlNiMkpzYjNoSmJuUmxjbTVoYkNJc0ltbHpjeUk2SWtOc2IzVmtRWFYwYUdWdWRHbGpZWFJwYjI1VFpYSjJhV05sSWl3aVpYaHdJam94TnpNM01EVTBNemczTENKcFlYUWlPakUzTXpjd05UQTNPRGNzSW01aVppSTZNVGN6TnpBMU1EYzROMzAuZ0tQRFF1RHZqR2Y0R2JQQ0xMZnVtU3A3NFNiNzlLRlVDNFdMWTZsdVRhYWQ2WHVyQUZ5SFpXaTNFUzlOblpyOHpGVXAzRUNaTi0wNk01dk94NEN6Uk1DSHdsRGpkb2c2MHJKVVVlVjlKem1GM1lULVZwUGZXTUUzcWtFU2xxcHI0aFFjREZGa3Z2RXgxaGRRVlhpYzE1YXNoVEpjYks5clFvQW5uNVhiWV82czFNTFAzRm1JRUFndnZhaF9LM1J2S1BDNVNrbjJsNXBPMERWbmVaQTB2LV9XYXV0WFplSjgyZ3o5S0IxbmRfOU14bTJpR1N2d09xbVA3RHIyUzR4ZFhKVnRfQWhQMDVKNHZjVFBROFRQeXcwcmxGbFhBdW51QnZZVXVqMFBSV0lBSWVZRVZiNFpoenZndGRiZE9JQkRSdFFUb0ZucTNvS1NKRWZrdHluZVpn"; // Replace with your Open Cloud API key
  const baseUrl = "https://apis.roblox.com/cloud/v2/users";

  async function getUserInfo(userId) {
    try {
      const endpoint = `${baseUrl}/${userId}`;

      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.code === "NOT_FOUND") {
          console.error(`User ID '${userId}' not found in Roblox's system.`);
          throw new Error(`User ID '${userId}' does not exist.`);
        }
        throw new Error(
          `Could not fetch Roblox user data: ${JSON.stringify(errorData)}`
        );
      }

      const userData = await response.json();

      return userData;
    } catch (error) {
      console.error("Error fetching user info:", error.message);
      throw error;
    }
  }

  async function getUserThumbnail(
    userId,
    size = 420,
    format = "PNG",
    shape = "ROUND"
  ) {
    try {
      const endpoint = `${baseUrl}/${userId}:generateThumbnail?size=${size}&format=${format}&shape=${shape}`;

      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
        },
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Could not fetch Roblox user thumbnail: ${errorData}`);
      }

      const data = await response.json();
      // Access the thumbnail URL correctly from `data.response.imageUri`
      if (!data.response || !data.response.imageUri) {
        console.error(
          "API did not return a valid thumbnail URL. Full response:",
          data
        );
        throw new Error("Thumbnail URL not returned by the API.");
      }

      return data.response.imageUri;
    } catch (error) {
      console.error("Error fetching user thumbnail:", error.message);
      throw error;
    }
  }

  return {
    getUserInfo,
    getUserThumbnail,
  };
})();

module.exports = RobloxUserAPI;
