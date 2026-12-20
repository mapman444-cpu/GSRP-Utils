const CONFIG = {
  LOG_CHANNEL_ID: '1558632229511634998', // channel id here
  ACCENT_COLOR: 0x000000,
  EPHEMERAL_REPLY: false,
};

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags,
} = require('discord.js');

function container(title, body, color = CONFIG.ACCENT_COLOR) {
  return new ContainerBuilder()
    .setAccentColor(color)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${title}`))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(body));
}

function v2(comp, ephemeral = false) {
  return {
    components: [comp],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
  };
}

async function sendLog(guild, body) {
  if (!CONFIG.LOG_CHANNEL_ID || CONFIG.LOG_CHANNEL_ID === 'YOUR_LOG_CHANNEL_ID') return;
  const channel = await guild.channels.fetch(CONFIG.LOG_CHANNEL_ID).catch(() => null);
  if (!channel?.isTextBased()) return;
  await channel.send(v2(container('Unban Log', body))).catch(() => {});
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user from the server')
    .addStringOption((opt) =>
      opt
        .setName('user')
        .setDescription('User ID or username#discriminator to unban')
        .setRequired(true),
    )
    .addStringOption((opt) =>
      opt.setName('reason').setDescription('Reason for the unban').setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const query = interaction.options.getString('user', true).trim();
    const reason = interaction.options.getString('reason') || 'No reason provided';

    const bans = await interaction.guild.bans.fetch();
    const ban = bans.find(
      (entry) =>
        entry.user.id === query ||
        entry.user.username.toLowerCase() === query.toLowerCase() ||
        `${entry.user.username}#${entry.user.discriminator}`.toLowerCase() === query.toLowerCase(),
    );

    if (!ban) {
      await interaction.reply(
        v2(container('Unban Failed', 'Could not find a banned user matching that ID or name.'), true),
      );
      return;
    }

    await interaction.guild.members.unban(ban.user.id, `${reason} | by ${interaction.user.tag}`);

    const body =
      `**User:** ${ban.user} (\`${ban.user.id}\`)\n` +
      `**Moderator:** ${interaction.user} (\`${interaction.user.id}\`)\n` +
      `**Reason:** ${reason}`;

    await interaction.reply(v2(container('Member Unbanned', body), CONFIG.EPHEMERAL_REPLY));
    await sendLog(interaction.guild, body);
  },
};