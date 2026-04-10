const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

// 🔧 設定
const INTRO_CHANNEL_NAME = "自己紹介";
const OUTPUT_CHANNEL_NAME = "general";
const FILE_NAME = "profiles.json";

// 設定読み込み
let config = {};
if (fs.existsSync("config.json")) {
  config = JSON.parse(fs.readFileSync("config.json", "utf-8"));
}

// データ読み込み
let profiles = {};
if (fs.existsSync(FILE_NAME)) {
  profiles = JSON.parse(fs.readFileSync(FILE_NAME, "utf-8"));
}

// 保存
function saveProfiles() {
  fs.writeFileSync(FILE_NAME, JSON.stringify(profiles, null, 2));
}

// 起動
client.once('clientReady', () => {
  console.log(`${client.user.tag} 起動完了 - vc検出.js:37`);
});

// 🧠 自己紹介保存
client.on('messageCreate', (message) => {
  if (message.author.bot) return;

  if (message.channel.name === INTRO_CHANNEL_NAME) {

    profiles[message.author.id] = {
      name: message.author.username,
      content: message.content,
      icon: message.author.displayAvatarURL()
    };

    saveProfiles();

    message.reply("✅ 自己紹介を保存したよ！");
  }
});

// 📢 VC入室検知
client.on('voiceStateUpdate', (oldState, newState) => {
  if (!oldState.channel && newState.channel) {

    const userId = newState.member.id;
    const profile = profiles[userId];

    const channel = newState.guild.channels.cache.find(
      ch => ch.name === OUTPUT_CHANNEL_NAME
    );

    if (!channel) return;

    if (profile) {

      // 🎨 Embed（画像風プロフィール）
      const embed = new EmbedBuilder()
        .setColor(0xffc0cb)
        .setTitle(`${profile.name} のプロフィール`)
        .setThumbnail(profile.icon)
        .setDescription(profile.content)
        .setFooter({ text: "VC参加時プロフィール表示" });

      channel.send({
        content: `🎤 ${profile.name} がVCに参加！`,
        embeds: [embed]
      });

    } else {
      channel.send(
        `🎤 ${newState.member.user.username} がVCに参加！（自己紹介未登録）`
      );
    }
  }
});

// ログイン
client.login(config.token);
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'profile') {

    const target = interaction.options.getUser('user') || interaction.user;
    const profile = profiles[target.id];

    if (!profile) {
      return interaction.reply({
        content: "❌ このユーザーは自己紹介が未登録です",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0xffc0cb)
      .setTitle(`${profile.name} のプロフィール`)
      .setThumbnail(profile.icon)
      .setDescription(profile.content)
      .setFooter({ text: "プロフィール表示" });

    await interaction.reply({
      embeds: [embed]
    });
  }
});
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  // =====================
  // /intro（登録）
  // =====================
  if (interaction.commandName === 'intro') {

    const content = interaction.options.getString('content');

    // JSON保存
    profiles[interaction.user.id] = {
      name: interaction.user.username,
      content: content,
      icon: interaction.user.displayAvatarURL()
    };

    saveProfiles();

    // チャンネル取得
    const channel = interaction.guild.channels.cache.find(
      ch => ch.name === INTRO_OUTPUT_CHANNEL
    );

    if (!channel) {
      return interaction.reply({
        content: "❌ 自己紹介チャンネルが見つからない",
        ephemeral: true
      });
    }

    // Embed作成
    const embed = new EmbedBuilder()
      .setColor(0x00ffcc)
      .setTitle(`${interaction.user.username} の自己紹介`)
      .setThumbnail(interaction.user.displayAvatarURL())
      .setDescription(content)
      .setFooter({ text: "自己紹介登録" });

    // チャンネルに投稿
    await channel.send({ embeds: [embed] });

    // 実行者には非公開で通知
    await interaction.reply({
      content: "✅ 自己紹介を保存＆投稿しました！",
      ephemeral: true
    });
  }

  // =====================
  // /profile（表示）
  // =====================
  if (interaction.commandName === 'profile') {

    const target = interaction.options.getUser('user') || interaction.user;
    const profile = profiles[target.id];

    if (!profile) {
      return interaction.reply({
        content: "❌ 未登録です",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0xffc0cb)
      .setTitle(`${profile.name} のプロフィール`)
      .setThumbnail(profile.icon)
      .setDescription(profile.content);

    await interaction.reply({ embeds: [embed] });
  }
});
client.on('voiceStateUpdate', (oldState, newState) => {

  // VCに入った瞬間
  if (!oldState.channel && newState.channel) {
    console.log(`${newState.member.user.username} がVCに参加 - vc検出.js:200`);

    const channel = newState.guild.channels.cache.find(
      ch => ch.name === "general"
    );

    if (channel) {
      channel.send(`🎤 ${newState.member.user.username} がVCに参加！`);
    }
  }

  // 退出も検出
  if (oldState.channel && !newState.channel) {
    console.log(`${oldState.member.user.username} がVC退出 - vc検出.js:213`);
  }

  // 移動も検出
  if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) {
    console.log(`${newState.member.user.username} がVC移動 - vc検出.js:218`);
  }

});
client.on('voiceStateUpdate', async (oldState, newState) => {

  if (!oldState.channel && newState.channel) {

    const userId = newState.member.id;
    const profile = profiles[userId];

    if (!profile) return;

    const message = `🎤 ${profile.name} がVC参加！\n📄 ${profile.content}`;

    try {
      // VCチャットに送信
      await newState.channel.send(message);
    } catch {

      // fallback
      const textChannel = newState.guild.channels.cache.find(
        ch => ch.name === "general"
      );

      if (textChannel) {
        textChannel.send(message);
      }
    }
  }

});