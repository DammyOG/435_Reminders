import { SlashCommandBuilder } from "discord.js";
import fs from "fs";
import { scheduleReminder } from "../scheduler/reminderScheduler.js";

const DAY_MAP = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };

function buildCron(hours, minutes, repeat, day, date) {
  switch (repeat) {
    case "daily":
      return `${minutes} ${hours} * * *`;
    case "weekly":
      return `${minutes} ${hours} * * ${DAY_MAP[day] ?? 1}`;
    case "monthly": {
      const dom = date ? parseInt(date.split("/")[0]) : new Date().getDate();
      return `${minutes} ${hours} ${dom} * *`;
    }
    default: { // once
      if (date) {
        const [month, dom] = date.split("/").map(Number);
        return `${minutes} ${hours} ${dom} ${month} *`;
      }
      return `${minutes} ${hours} * * *`;
    }
  }
}

export const remindCommand = {
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("Create a reminder")
    .addStringOption(option =>
      option.setName("message").setDescription("Reminder message").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("time").setDescription("Time in HH:MM (24-hour, e.g. 16:00)").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("repeat")
        .setDescription("How often to repeat")
        .addChoices(
          { name: "Once", value: "once" },
          { name: "Daily", value: "daily" },
          { name: "Every week", value: "weekly" },
          { name: "Every month", value: "monthly" }
        )
    )
    .addStringOption(option =>
      option.setName("day")
        .setDescription("Day of the week (for weekly repeats)")
        .addChoices(
          { name: "Monday", value: "monday" },
          { name: "Tuesday", value: "tuesday" },
          { name: "Wednesday", value: "wednesday" },
          { name: "Thursday", value: "thursday" },
          { name: "Friday", value: "friday" },
          { name: "Saturday", value: "saturday" },
          { name: "Sunday", value: "sunday" }
        )
    )
    .addStringOption(option =>
      option.setName("date")
        .setDescription("Date as MM/DD — for once (e.g. 03/15) or monthly day-of-month (e.g. 01)")
    ),

  async execute(interaction) {
    const message = interaction.options.getString("message");
    const time    = interaction.options.getString("time");
    const repeat  = interaction.options.getString("repeat") ?? "once";
    const day     = interaction.options.getString("day");
    const date    = interaction.options.getString("date");

    const [hours, minutes] = time.split(":").map(Number);
    if (isNaN(hours) || isNaN(minutes) || hours > 23 || minutes > 59) {
      return interaction.reply({ content: "Invalid time — use HH:MM (e.g. 16:00).", ephemeral: true });
    }
    if (repeat === "weekly" && !day) {
      return interaction.reply({ content: "Pick a day when using weekly repeat.", ephemeral: true });
    }

    const cron = buildCron(hours, minutes, repeat, day, date);
    const recurring = repeat !== "once";
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const entry = { id, message, cron, recurring };

    const reminders = JSON.parse(fs.readFileSync("./src/data/reminders.json", "utf8"));
    reminders.push(entry);
    fs.writeFileSync("./src/data/reminders.json", JSON.stringify(reminders, null, 2));

    scheduleReminder(interaction.client, entry);

    const labels = {
      once:    date ? `once on ${date} at ${time}` : `once at ${time} today`,
      daily:   `every day at ${time}`,
      weekly:  `every ${day} at ${time}`,
      monthly: `monthly${date ? ` on the ${date}` : ""} at ${time}`,
    };
    await interaction.reply(`Reminder set: ${labels[repeat]}`);
  }
};
