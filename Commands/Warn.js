const CONFIG = {
  LOG_CHANNEL_ID: '1558632229511634998', // channel id here
  ACCENT_COLOR: 0xfee75c,
  EPHEMERAL_REPLY: false,
  DM_USER: true, // dm user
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
  await channel.send(v2(container('Warn Log', body))).catch(() => {});
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Member to warn').setRequired(true),
    )
    .addStringOption((opt) =>
      opt.setName('reason').setDescription('Reason for the warning').setRequired(true),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);

    if (user.id === interaction.user.id) {
      await interaction.reply(v2(container('Warn Failed', 'You cannot warn yourself.'), true));
      return;
    }

    if (user.bot) {
      await interaction.reply(v2(container('Warn Failed', 'You cannot warn a bot.'), true));
      return;
    }

    const body =
      `**User:** ${user} (\`${user.id}\`)\n` +
      `**Moderator:** ${interaction.user} (\`${interaction.user.id}\`)\n` +
      `**Reason:** ${reason}\n` +
      `**Server:** ${interaction.guild.name}`;

    if (CONFIG.DM_USER) {
      await user
        .send({
          components: [
            container(
              `You have been warned in ${interaction.guild.name}`,
              `You were warned by ${interaction.user}.\n**Reason:** ${reason}`,
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        })
        .catch(() => {});
    }

    await interaction.reply(v2(container('Member Warned', body), CONFIG.EPHEMERAL_REPLY));
    await sendLog(interaction.guild, body);
  },
};