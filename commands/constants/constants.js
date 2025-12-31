const fs = require("fs");
const path = require("path");

const constants = JSON.parse(
  fs.readFileSync(path.join(__dirname, "constants.json"), "utf8")
);

const {
  GeneralManagerRoleID,
  freeAgentRoleID,
  HeadCoachRoleID,
  ScheduleManagerRoleID,
  StreamerRoleID,
  RefereeRoleID,
  ScheduleChannelID,
  teams,
  LeaguePersonnelID,
  TransactionsChannel,
  RegisterChannelID,
  leagueMembershipRoleID,
  BotDeveloper,
  BotAllAccess,
  SuspensionsChannelID,
  SuspendedRoleID,
  LogChannelID,
  DemandsChannelID,
  JurisdictionID,
  HeadJurisdictionID,
} = constants;

module.exports = {
  GeneralManagerRoleID,
  freeAgentRoleID,
  HeadCoachRoleID,
  ScheduleManagerRoleID,
  StreamerRoleID,
  RefereeRoleID,
  ScheduleChannelID,
  teams,
  LeaguePersonnelID,
  TransactionsChannel,
  RegisterChannelID,
  leagueMembershipRoleID,
  BotDeveloper,
  BotAllAccess,
  SuspensionsChannelID,
  SuspendedRoleID,
  LogChannelID,
  DemandsChannelID,
  JurisdictionID,
  HeadJurisdictionID,
};
