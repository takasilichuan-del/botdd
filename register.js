const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('intro')
    .setDescription('自己紹介を登録')
    .addStringOption(option =>
      option.setName('content')
        .setDescription('自己紹介の内容')
        .setRequired(true)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('profile')
    .setDescription('プロフィール表示')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('対象ユーザー')
        .setRequired(false)
    )
    .toJSON()
];

const rest = new REST({ version: '10' }).setToken("YOUR_BOT_TOKEN");

(async () => {
  await rest.put(
    Routes.applicationCommands("YOUR_CLIENT_ID"),
    { body: commands }
  );
  console.log("コマンド登録完了 - register.js:32");
})();