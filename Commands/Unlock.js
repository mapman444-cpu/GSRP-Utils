
const CONFIG = {
    LOG_CHANNEL_ID: "1558632229511634998",
    ACCENT_COLOR: 0x57f287,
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
} = require("discord.js");



function container(title, body, color = CONFIG.ACCENT_COLOR) {
    return new ContainerBuilder()
        .setAccentColor(color)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## ${title}`)
        )
        .addSeparatorComponents(
            new SeparatorBuilder()
                .setDivider(true)
                .setSpacing(SeparatorSpacingSize.Small)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(body)
        );
}

function v2(comp, ephemeral = false) {
    return {
        components: [comp],
        flags: MessageFlags.IsComponentsV2 |
            (ephemeral ? MessageFlags.Ephemeral : 0),
    };
}


async function sendLog(guild, body) {
    try {
        if (!CONFIG.LOG_CHANNEL_ID) return;

        const channel = await guild.channels.fetch(
            CONFIG.LOG_CHANNEL_ID
        );

        if (channel?.isTextBased()) {
            await channel.send(
                v2(container("Unlock Log", body))
            );
        }
    } catch (error) {
        console.error("[UNLOCK] Logging error:", error);
    }
}



module.exports = {
    data: new SlashCommandBuilder()
        .setName("unlock")
        .setDescription("Synchronize this channel with its category permissions.")
        .addStringOption(option =>
            option
                .setName("reason")
                .setDescription("Reason for unlocking")
                .setRequired(false)
        )
        .setDefaultMemberPermissions(
            PermissionFlagsBits.ManageChannels
        ),

    async execute(interaction) {
        const channel = interaction.channel;

        const reason =
            interaction.options.getString("reason") ||
            "No reason provided";

        await interaction.deferReply({
            ephemeral: CONFIG.EPHEMERAL_REPLY,
        });

        try {
            if (!channel || !channel.permissionOverwrites) {
                return interaction.editReply(
                    v2(
                        container(
                            "Unlock Failed",
                            "This channel cannot be unlocked."
                        ),
                        CONFIG.EPHEMERAL_REPLY
                    )
                );
            }

            if (!channel.parent) {
                return interaction.editReply(
                    v2(
                        container(
                            "Unlock Failed",
                            "This channel is not inside a category. It cannot synchronize category permissions."
                        ),
                        CONFIG.EPHEMERAL_REPLY
                    )
                );
            }

            const botMember = interaction.guild.members.me;

            if (!botMember.permissions.has(
                PermissionFlagsBits.ManageRoles
            )) {
                return interaction.editReply(
                    v2(
                        container(
                            "Missing Permissions",
                            "I need **Manage Roles** permission."
                        ),
                        true
                    )
                );
            }

            await channel.lockPermissions({
                reason: `${reason} | by ${interaction.user.tag}`,
            });

            const body =
                `**Channel:** ${channel}\n` +
                `**Category:** ${channel.parent}\n` +
                `**Moderator:** ${interaction.user} (\`${interaction.user.id}\`)\n` +
                `**Reason:** ${reason}\n\n` +
                "Channel permissions have been synchronized with the category.";

            await interaction.editReply(
                v2(
                    container("Channel Unlocked", body),
                    CONFIG.EPHEMERAL_REPLY
                )
            );

            await sendLog(interaction.guild, body);

            console.log(
                `[UNLOCK] ${channel.name} synchronized with ${channel.parent.name} by ${interaction.user.tag}`
            );

        } catch (error) {
            console.error("[UNLOCK] Error:", error);

            await interaction.editReply(
                v2(
                    container(
                        "Unlock Failed",
                        error.code === 50013
                            ? "I don't have permission to manage channel permissions."
                            : `An error occurred:\n\`${error.message}\``
                    ),
                    true
                )
            ).catch(() => {});
        }
    },
};
