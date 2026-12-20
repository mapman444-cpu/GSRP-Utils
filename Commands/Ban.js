const CONFIG = {
  LOG_CHANNEL_ID: '1558632229511634998', // channel id here
  ACCENT_COLOR: 0x000000,
  EPHEMERAL_REPLY: false,
  DEFAULT_DELETE_DAYS: 7, 
};

const MAX_TIMEOUT_MS = 2147483647;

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

function parseDuration(input) {
  if (!input) return null;
  const raw = String(input).trim().toLowerCase();
  if (['perm', 'permanent', 'forever', '0'].includes(raw)) return null;

  const match = raw.match(/^(\d+)\s*(s|sec|secs|seconds|m|min|mins|minutes|h|hr|hrs|hours|d|day|days|w|wk|week|weeks)$/);
  if (!match) return undefined;

  const amount = Number(match[1]);
  const unit = match[2];
  const ms = {
    s: 1000,
    sec: 1000,
    secs: 1000,
    seconds: 1000,
    m: 60_000,
    min: 60_000,
    mins: 60_000,
    minutes: 60_000,
    h: 3_600_000,
    hr: 3_600_000,
    hrs: 3_600_000,
    hours: 3_600_000,
    d: 86_400_000,
    day: 86_400_000,
    days: 86_400_000,
    w: 604_800_000,
    wk: 604_800_000,
    week: 604_800_000,
    weeks: 604_800_000,
  }[unit];

  return amount * ms;
}

function formatDuration(ms) {
  if (ms == null) return 'Permanent';
  const total = Math.floor(ms / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s && !d) parts.push(`${s}s`);
  return parts.join(' ') || '0s';
}

function moderateError(moderator, target, user) {
  if (user.id === moderator.id) return 'You cannot ban yourself.';
  if (user.id === moderator.client.user.id) return 'I cannot ban myself.';
  if (user.id === moderator.guild.ownerId) return 'You cannot ban the server owner.';
  if (!target) return null;
  const me = moderator.guild.members.me;
  if (!target.bannable || target.roles.highest.position >= me.roles.highest.position) {
    return 'I cannot ban that member (role hierarchy or missing permissions).';
  }
  if (
    moderator.id !== moderator.guild.ownerId &&
    target.roles.highest.position >= moderator.roles.highest.position
  ) {
    return 'You cannot ban that member because their role is higher or equal to yours.';
  }
  return null;
}

async function sendLog(guild, title, body) {
  if (!CONFIG.LOG_CHANNEL_ID || CONFIG.LOG_CHANNEL_ID === 'YOUR_LOG_CHANNEL_ID') return;
  const channel = await guild.channels.fetch(CONFIG.LOG_CHANNEL_ID).catch(() => null);
  if (!channel?.isTextBased()) return;
  await channel.send(v2(container(title, body))).catch(() => {});
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Member to ban').setRequired(true),
    )
    .addStringOption((opt) =>
      opt.setName('reason').setDescription('Reason for the ban').setRequired(true),
    )
    .addStringOption((opt) =>
      opt
        .setName('duration')
        .setDescription('Duration (e.g. 7d, 24h). Leave empty for permanent')
        .setRequired(false),
    )
    .addIntegerOption((opt) =>
      opt
        .setName('delete_days')
        .setDescription('Days of messages to delete (0–7)')
        .setRequired(false)
        .setMinValue(0)
        .setMaxValue(7),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);
    const durationRaw = interaction.options.getString('duration');
    const deleteDays =
      interaction.options.getInteger('delete_days') ?? CONFIG.DEFAULT_DELETE_DAYS;
    const durationMs = parseDuration(durationRaw);

    if (durationMs === undefined) {
      await interaction.reply(
        v2(container('Ban Failed', 'Invalid duration. Try `30m`, `2h`, `7d`, or leave it empty for permanent.'), true),
      );
      return;
    }

    if (durationMs != null && durationMs > MAX_TIMEOUT_MS) {
      await interaction.reply(
        v2(container('Ban Failed', 'Timed bans in this standalone script cannot exceed about 24 days. Use a permanent ban instead.'), true),
      );
      return;
    }

    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const error = moderateError(interaction.member, member, user);
    if (error) {
      await interaction.reply(v2(container('Ban Failed', error), true));
      return;
    }

    await interaction.guild.members.ban(user.id, {
      reason: `${reason} | by ${interaction.user.tag}`,
      deleteMessageSeconds: deleteDays * 86_400,
    });

    const expires = durationMs ? `<t:${Math.floor((Date.now() + durationMs) / 1000)}:R>` : 'Never';
    const body =
      `**User:** ${user} (\`${user.id}\`)\n` +
      `**Moderator:** ${interaction.user} (\`${interaction.user.id}\`)\n` +
      `**Reason:** ${reason}\n` +
      `**Duration:** ${formatDuration(durationMs)}\n` +
      `**Expires:** ${expires}`;

    await interaction.reply(v2(container('Member Banned', body), CONFIG.EPHEMERAL_REPLY));
    await sendLog(interaction.guild, 'Ban Log', body);

    if (durationMs) {
      setTimeout(async () => {
        await interaction.guild.members
          .unban(user.id, 'Temporary ban expired')
          .catch(() => {});
        await sendLog(
          interaction.guild,
          'Temp Ban Expired',
          `**User:** ${user} (\`${user.id}\`)\nAutomatically unbanned after ${formatDuration(durationMs)}.`,
        );
      }, durationMs);
    }
  },
};