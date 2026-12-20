
const {
    ChannelType,
    PermissionFlagsBits,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    MessageFlags,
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
    general: "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b21c46a&is=6b2072ea&hm=3e906f12baba770ac5b0ab82ef688f6d8299996de3bac6bfbe92c8ea18de128f&animated=true",
    highranking: "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b21c46a&is=6b2072ea&hm=3e906f12baba770ac5b0ab82ef688f6d8299996de3bac6bfbe92c8ea18de128f&animated=true",
    department: "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b21c46a&is=6b2072ea&hm=3e906f12baba770ac5b0ab82ef688f6d8299996de3bac6bfbe92c8ea18de128f&animated=true",
};

module.exports = {
    customID: "support:ticketreason",

    async execute(interaction, client, args) {
        const type = args[0];
        const { guild, user } = interaction;

        const label = TYPE_LABELS[type];
        const categoryId = CATEGORIES[type];
        const reason = interaction.fields.getTextInputValue("reason");

        await interaction.deferReply({
            flags: MessageFlags.Ephemeral,
        });

        try {
            if (!guild || !label || !TICKET_ROLES[type]) {
                return interaction.editReply({
                    content: "Invalid ticket type or server.",
                });
            }

            const existing = await SupportModel.findOne({
                userId: user.id,
                type,
            });

            if (existing) {
                const existingChannel = await guild.channels.fetch(existing.channelId).catch(() => null);

                if (existingChannel) {
                    return interaction.editReply({
                        components: [
                            new ContainerBuilder().addTextDisplayComponents((t) =>
                                t.setContent(
                                    `You already have an open **${label}** ticket: <#${existing.channelId}>`
                                )
                            ),
                        ],
                        flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
                    });
                }

                await SupportModel.deleteOne({
                    userId: user.id,
                    type,
                });
            }

            // Get only the staff roles assigned to this ticket type.
            const staffRoles = [];

            for (const roleId of TICKET_ROLES[type]) {
                const role = await guild.roles.fetch(roleId).catch(() => null);

                if (!role) {
                    console.error(`[SUPPORT] Invalid or missing role: ${roleId}`);

                    return interaction.editReply({
                        content: `Ticket creation failed. The configured staff role \`${roleId}\` could not be found.`,
                    });
                }

                staffRoles.push(role);
            }

            const category = await guild.channels.fetch(categoryId).catch(() => null);

            if (!category || category.type !== ChannelType.GuildCategory) {
                return interaction.editReply({
                    content: "Ticket creation failed. The configured ticket category could not be found.",
                });
            }

            const permissionOverwrites = [
                {
                    id: guild.roles.everyone.id,
                    deny: [PermissionFlagsBits.ViewChannel],
                },
                {
                    id: user.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory,
                        PermissionFlagsBits.AttachFiles,
                    ],
                },
                ...staffRoles.map((role) => ({
                    id: role.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory,
                        PermissionFlagsBits.AttachFiles,
                    ],
                })),
            ];

            const channel = await guild.channels.create({
                name: `🔴-${user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 90),
                type: ChannelType.GuildText,
                parent: category.id,
                permissionOverwrites,
            });

            try {
                await SupportModel.create({
                    userId: user.id,
                    channelId: channel.id,
                    type,
                });
            } catch (error) {
                await channel.delete().catch(() => {});
                throw error;
            }

            let robloxUsername = null;
            let robloxId = null;
            let robloxCreatedTs = null;

            try {
                const roblox = await getRobloxInfo(user.id, interaction, client);

                if (roblox && !roblox.error) {
                    robloxUsername = roblox.username;
                    robloxId = roblox.robloxId;
                    robloxCreatedTs = roblox.createdTs;
                }
            } catch (error) {
                console.error("[SUPPORT] Roblox lookup failed:", error);
            }

            // Build role mentions for this ticket type only.
            const roleMentions = staffRoles.map((role) => `<@&${role.id}>`).join(" ");

            const ticketContainer = new ContainerBuilder()
                .addTextDisplayComponents((t) =>
                    t.setContent(`${roleMentions} | <@${user.id}>`)
                )
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder().setURL(BANNERS[type])
                    )
                )
                .addSeparatorComponents((s) => s.setDivider(false))
                .addTextDisplayComponents((t) =>
                    t.setContent(
                        `## ${label} - ${user.username}\n**Reason:** ${reason}\n\nPlease wait for a staff member to assist you.`
                    )
                );

            if (robloxUsername && robloxId) {
                const profileLink = `https://www.roblox.com/users/${robloxId}/profile`;

                const joinedLine =
                    robloxCreatedTs !== null
                        ? `\n-# **Creation Date:** <t:${robloxCreatedTs}:D>`
                        : "";

                ticketContainer
                    .addSeparatorComponents((s) => s.setDivider(false))
                    .addTextDisplayComponents((s) =>
                        s.setContent(
                            `## Roblox Information\n-# **Roblox Profile:** [${robloxUsername}](${profileLink})\n-# **User ID:** ${robloxId}${joinedLine}`
                        )
                    );
            }

            ticketContainer
                .addSeparatorComponents((s) => s.setDivider(false))
                .addTextDisplayComponents((s) =>
                    s.setContent("-# Use the button below to close this ticket.")
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setCustomId("closeSupport:button")
                            .setLabel("Close Ticket")
                            .setStyle(ButtonStyle.Secondary)
                    )
                );

            await channel.send({
                components: [ticketContainer],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: {
                    roles: staffRoles.map((role) => role.id),
                    users: [user.id],
                },
            });

            await interaction.editReply({
                components: [
                    new ContainerBuilder().addTextDisplayComponents((t) =>
                        t.setContent(
                            `Your **${label}** ticket has been created: <#${channel.id}>`
                        )
                    ),
                ],
                flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
            });

        } catch (error) {
            console.error("[SUPPORT] Ticket creation error:", error);

            await interaction.editReply({
                content: "An error occurred while creating your ticket. Please contact staff.",
            }).catch(() => {});
        }
    },
};
