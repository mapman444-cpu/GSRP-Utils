const {
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  TextDisplayBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  SeparatorBuilder,
  MessageFlags,
  TextInputBuilder,
  TextInputStyle,
  ModalBuilder,
} = require("discord.js");
const { getRobloxInfo } = require("../Utils/docksystem");
const SupportModel = require("../Database/Models/SupportModel");

const TICKET_ROLES = {
  department: ["1558632223413116981"],
  highranking: ["1558632223501193235"],
  general: ["1558632223488348254"],
};

const CATEGORIES = {
  general: "1558632230132252728",
  highranking: "1558632230421536802",
  department: "1558632230132252732",
};

const TYPE_LABELS = {
  general: "General Support",
  highranking: "Highrank Support",
  department: "Department Support",
};

const BANNERS = {
  general: "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b21c46a&is=6b2072ea&hm=3e906f12baba770ac5b0ab82ef688f6d8299996de3bac6bfbe92c8ea18de128f&animated=true&",
  highranking: "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b21c46a&is=6b2072ea&hm=3e906f12baba770ac5b0ab82ef688f6d8299996de3bac6bfbe92c8ea18de128f&animated=true&",
  department: "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b21c46a&is=6b2072ea&hm=3e906f12baba770ac5b0ab82ef688f6d8299996de3bac6bfbe92c8ea18de128f&animated=true&",
};

module.exports = {
  customID: "support:menu",
  execute: async function (interaction, client, args) {
    const { user } = interaction;
    const type = interaction.values[0];
    const label = TYPE_LABELS[type];

    const existing = await SupportModel.findOne({
      userId: user.id,
      type,
    }).catch(() => null);
    if (existing) {
      return interaction.reply({
        components: [
          new ContainerBuilder().addTextDisplayComponents((t) =>
            t.setContent(
              `You already have an open **${label}** ticket: <#${existing.channelId}>`,
            ),
          ),
        ],
        flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
      });
    }

    const modal = new ModalBuilder()
      .setCustomId(`support:ticketreason_${type}`)
      .setTitle(`${label} - Reason`);

    const reasonInput = new TextInputBuilder()
      .setCustomId("reason")
      .setLabel("Please describe your issue")
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder("Enter the reason for your ticket...")
      .setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));

    return interaction.showModal(modal);
  },
};
