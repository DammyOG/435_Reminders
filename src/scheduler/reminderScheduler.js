import cron from "node-cron";
import fs from "fs";

export function scheduleReminder(client, reminder) {
  const task = cron.schedule(reminder.cron, async () => {
    const channel = await client.channels.fetch(process.env.CHANNEL_ID);
    if (channel?.isTextBased()) {
      channel.send(`@everyone ${reminder.message}`);
    }
    if (!reminder.recurring) {
      task.stop();
      const reminders = JSON.parse(fs.readFileSync("./src/data/reminders.json", "utf8"));
      fs.writeFileSync(
        "./src/data/reminders.json",
        JSON.stringify(reminders.filter(r => r.id !== reminder.id), null, 2)
      );
    }
  });
}

export function startReminderScheduler(client) {
  const reminders = JSON.parse(fs.readFileSync("./src/data/reminders.json", "utf8"));
  for (const reminder of reminders) {
    if (reminder.cron) scheduleReminder(client, reminder);
  }
}
