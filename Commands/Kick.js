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

function moderateError(moderator, target) {
  if (!target) return 'That user is not in this server.';
  if (target.id === moderator.id) return 'You cannot kick yourself.';
  if (target.id === moderator.client.user.id) return 'I cannot kick myself.';
  if (target.id === moderator.guild.ownerId) return 'You cannot kick the server owner.';
  const me = moderator.guild.members.me;
  if (!target.kickable || target.roles.highest.position >= me.roles.highest.position) {
    return 'I cannot kick that member (role hierarchy or missing permissions).';
  }
  if (
    moderator.id !== moderator.guild.ownerId &&
    target.roles.highest.position >= moderator.roles.highest.position
  ) {
    return 'You cannot kick that member because their role is higher or equal to yours.';
  }
  return null;
}

async function sendLog(guild, body) {
  if (!CONFIG.LOG_CHANNEL_ID || CONFIG.LOG_CHANNEL_ID === 'YOUR_LOG_CHANNEL_ID') return;
  const channel = await guild.channels.fetch(CONFIG.LOG_CHANNEL_ID).catch(() => null);
  if (!channel?.isTextBased()) return;
  await channel.send(v2(container('Kick Log', body))).catch(() => {});
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from the server')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Member to kick').setRequired(true),
    )
    .addStringOption((opt) =>
      opt.setName('reason').setDescription('Reason for the kick').setRequired(true),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const error = moderateError(interaction.member, member);

    if (error) {
      await interaction.reply(v2(container('Kick Failed', error), true));
      return;
    }

    await member.kick(`${reason} | by ${interaction.user.tag}`);

    const body =
      `**User:** ${user} (\`${user.id}\`)\n` +
      `**Moderator:** ${interaction.user} (\`${interaction.user.id}\`)\n` +
      `**Reason:** ${reason}`;

    await interaction.reply(v2(container('Member Kicked', body), CONFIG.EPHEMERAL_REPLY));
    await sendLog(interaction.guild, body);
  },
};