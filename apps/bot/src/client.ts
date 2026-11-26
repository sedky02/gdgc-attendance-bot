import {
  Client,
  Collection,
  GatewayIntentBits,
  type ChatInputCommandInteraction,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";
import * as pingCommand from "./commands/ping/index.js";
import * as createMeetingTypeCommand from "./commands/create-meeting-type/index.js";
import * as editMeetingTypeCommand from "./commands/edit-meeting-type/index.js";
import * as deleteMeetingTypeCommand from "./commands/delete-meeting-type/index.js";
import * as startMeetingCommand from "./commands/start-meeting/index.js";
import * as pauseMeetingCommand from "./commands/pause-meeting/index.js";
import * as resumeMeetingCommand from "./commands/resume-meeting/index.js";
import * as endMeetingCommand from "./commands/end-meeting/index.js";
import * as cancelMeetingCommand from "./commands/cancel-meeting/index.js";
import * as meetingStatusCommand from "./commands/meeting-status/index.js";
import * as startEventCommand from "./commands/start-event/index.js";

export interface Command {
  // Commands with options build a SlashCommandOptionsOnlyBuilder, so accept anything that serializes.
  data: { name: string; toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody };
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
}

export const commands = new Collection<string, Command>(
  [
    pingCommand,
    createMeetingTypeCommand,
    editMeetingTypeCommand,
    deleteMeetingTypeCommand,
    startMeetingCommand,
    pauseMeetingCommand,
    resumeMeetingCommand,
    endMeetingCommand,
    cancelMeetingCommand,
    meetingStatusCommand,
    startEventCommand,
  ].map((command) => [command.data.name, command]),
);

export function createClient() {
  return new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers],
  });
}
