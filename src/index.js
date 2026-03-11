import { Client, GatewayIntentBits } from "discord.js";
import dotenv from "dotenv";
import { remindCommand } from "./commands/remind.js";
import { startReminderScheduler } from "./scheduler/reminderScheduler.js";

dotenv.config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once("ready", () => {

  console.log(`Logged in as ${client.user?.tag}`);

  startReminderScheduler(client);

});

client.on("interactionCreate", async interaction => {

  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "remind") {
    await remindCommand.execute(interaction);
  }

});

client.login(process.env.TOKEN);