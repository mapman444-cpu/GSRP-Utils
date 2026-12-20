const CONFIG = {
    LOG_CHANNEL_ID: "1558632229511634998", 
    ACCENT_COLOR: 0xed4245,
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
                v2(container("Lock Log", body))
            );
        }
    } catch (error) {
        console.error("Lock command - Logging error:", error);
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName("lock")
        .setDescription("Disable sending messages using existing channel permissions.")
        .addStringOption(option =>
            option
                .setName("reason")
                .setDescription("Reason for locking")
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
            if (!channel?.permissionOverwrites) {
                return interaction.editReply(
                    v2(
                        container(
                            "Lock Failed",
                            "This channel cannot be locked."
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

            const overwrites = [
                ...channel.permissionOverwrites.cache.values()
            ];

            if (overwrites.length === 0) {
                return interaction.editReply(
                    v2(
                        container(
                            "Lock Failed",
                            "No existing permission overwrites were found. No new role overwrites were created."
                        ),
                        CONFIG.EPHEMERAL_REPLY
                    )
                );
            }

            for (const overwrite of overwrites) {
                await channel.permissionOverwrites.edit(
                    overwrite.id,
                    {
                        SendMessages: false,
                    },
                    {
                        reason: `${reason} | by ${interaction.user.tag}`,
                    }
                );
            }

            const body =
                `**Channel:** ${channel}\n` +
                `**Moderator:** ${interaction.user} (\`${interaction.user.id}\`)\n` +
                `**Reason:** ${reason}\n\n` +
                `**Permission overwrites updated:** ${overwrites.length}\n` +
                "Existing permission entries were updated. No new role overwrites were created.";

            await interaction.editReply(
                v2(
                    container("Channel Locked", body),
                    CONFIG.EPHEMERAL_REPLY
                )
            );

            await sendLog(interaction.guild, body);

            console.log(
                `Lock command - ${channel.name} locked by ${interaction.user.tag}`
            );

        } catch (error) {
            console.error("Lock command - Error:", error);

            await interaction.editReply(
                v2(
                    container(
                        "Lock Failed",
                        error.code === 50013
                            ? "I don't have permission to modify this channel."
                            : `An error occurred:\n\`${error.message}\``
                    ),
                    true
                )
            ).catch(() => {});
        }
    },
};
