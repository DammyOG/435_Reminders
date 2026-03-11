import { REST, Routes } from "discord.js";
import dotenv from "dotenv";
import { remindCommand } from "./commands/remind.js";

dotenv.config();

const commands = [remindCommand.data.toJSON()];

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {

  await rest.put(
    Routes.applicationGuildCommands(
      process.env.CLIENT_ID,
      process.env.GUILD_ID
    ),
    { body: commands }
  );

  console.log("Commands deployed");

})();