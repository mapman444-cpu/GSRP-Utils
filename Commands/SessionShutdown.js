
const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
} = require("discord.js");

const SessionsModel = require("../Database/Models/SessionSchema.js");

const channelId = "1561476265691582647";
const allowedRole = "1558632223501193235";
const notificationRoleId = "1558632223370907717";

const headerImage =
    "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210413019207/6AB53A3F-4FBA-45A8-854B-209A1B6B48F9.png?ex=6b270a6a&is=6b25b8ea&hm=e731ba0d6093f6ced3a0282f59eab91f36c9f66add541af5a9fd97963e24adfa&";

module.exports = {
    roles: [allowedRole],

    data: new SlashCommandBuilder()
        .setName("session-shutdown")
        .setDescription("Host a session shutdown."),

    async execute(interaction, client) {
        if (!interaction.member.roles.cache.has(allowedRole)) {
            return interaction.reply({
                content: "You do not have permission to use this command.",
                flags: MessageFlags.Ephemeral,
            });
        }

        try {
            await interaction.deferReply({
                flags: MessageFlags.Ephemeral,
            });

            const channel = await interaction.guild.channels.fetch(channelId);

            if (!channel || !channel.isTextBased() || !channel.messages) {
                throw new Error("The session shutdown channel could not be found.");
            }

            const savedSession = await SessionsModel.findOne({
                channelId,
            }).lean();

            const protectedPanelId = savedSession?.messageId;

            const joinButton = new ButtonBuilder()
                .setLabel("Quick Join")
                .setStyle(ButtonStyle.Link)
                .setURL("https://erlc.gg/join?code=gsRPN")
                .setDisabled(true);

            const notificationButton = new ButtonBuilder()
                .setCustomId("sessionsRole:button")
                .setEmoji("🔔")
                .setStyle(ButtonStyle.Secondary);

            const container = new ContainerBuilder()
                .setAccentColor(0x37373E)
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder()
                            .setURL(headerImage)
                            .setDescription("Georgia State Roleplay banner")
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        [
                            "# Georgia State Roleplay Session Shutdown",
                            "",
                            "> The in-game server is currently shut down. Please refrain from attempting to join during this time.",
                            "",
                            `> Be sure to obtain the <@&${notificationRoleId}> role to be notified about the next session!`,
                            "",
                            "> Thanks for a great session, Georgia! We will be back tomorrow!",
                            "> -# Click 🔔 to receive the session ping role!"
                        ].join("\n")
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        joinButton,
                        notificationButton
                    )
                );

            client.sessionStatus = "offline";

            await channel.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: {
                    parse: [],
                },
            });

            if (typeof client.refreshSessionPanel === "function") {
                try {
                    await client.refreshSessionPanel();
                } catch (error) {
                    console.error(
                        "Failed to refresh the session panel:",
                        error
                    );
                }
            }

            const sessionKeywords = [
                "Georgia State Roleplay session startup",
                "Georgia State Roleplay session start-up",
                "Georgia State Roleplay session boost",
                "Georgia State Roleplay session full",
                "Georgia State Roleplay session vote",
            ];

            let before;
            let deletedCount = 0;
            let scannedCount = 0;

            const maxMessagesToScan = 500;

            while (scannedCount < maxMessagesToScan) {
                const remaining = maxMessagesToScan - scannedCount;

                const options = {
                    limit: Math.min(100, remaining),
                };

                if (before) {
                    options.before = before;
                }

                const messages = await channel.messages.fetch(options);

                if (messages.size === 0) break;

                before = messages.last().id;
                scannedCount += messages.size;

                for (const message of messages.values()) {
                    if (message.author.id !== client.user.id) continue;

                    if (
                        protectedPanelId &&
                        message.id === protectedPanelId
                    ) {
                        continue;
                    }

                    const componentText = message.components
                        .map(component =>
                            JSON.stringify(component.toJSON())
                        )
                        .join(" ");

                    const embedText = message.embeds
                        .map(embed =>
                            JSON.stringify(embed.toJSON())
                        )
                        .join(" ");

                    const searchableText = [
                        message.content,
                        componentText,
                        embedText,
                    ]
                        .join(" ")
                        .toLowerCase();

                    const isSessionAnnouncement =
                        sessionKeywords.some(keyword =>
                            searchableText.includes(keyword.toLowerCase())
                        );

                    if (!isSessionAnnouncement) continue;

                    try {
                        await message.delete();
                        deletedCount++;
                    } catch (error) {
                        console.error(
                            `Could not delete session message ${message.id}:`,
                            error.message
                        );
                    }
                }

                if (messages.size < options.limit) break;
            }

            console.log(
                [
                    "Session shutdown completed.",
                    `Scanned ${scannedCount} messages.`,
                    `Deleted ${deletedCount} session announcement(s).`,
                ].join(" ")
            );

            await interaction.editReply({
                content: "Successfully shut down the in-game server.",
            });

        } catch (error) {
            console.error(
                "Error executing /session-shutdown:",
                error
            );

            await interaction.editReply({
                content:
                    "The session shutdown encountered an error. Check the bot console.",
            }).catch(() => {});
        }
    },
};
