const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MediaGalleryBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
} = require("discord.js");

const crypto = require("crypto");

const channelId = "1561476265691582647";
const allowedRole = "1558632223488348252";

module.exports = {
    roles: [allowedRole],

    data: new SlashCommandBuilder()
        .setName("session-vote")
        .setDescription("Host a session vote."),

    generateSessionId() {
        return crypto.randomBytes(6).toString("hex");
    },

    async execute(interaction, client) {
        // Check permissions before executing the command.
        if (!interaction.member.roles.cache.has(allowedRole)) {
            return interaction.reply({
                content: "You do not have permission to use this command.",
                flags: MessageFlags.Ephemeral,
            });
        }

        await interaction.deferReply({
            flags: MessageFlags.Ephemeral,
        });

        try {
            const pollSessionId = this.generateSessionId();

            const container = new ContainerBuilder()
                .setAccentColor(0x37373E)
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        item =>
                            item.setURL(
                                "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210413019207/6AB53A3F-4FBA-45A8-854B-209A1B6B48F9.png?ex=6b270a6a&is=6b25b8ea&hm=e731ba0d6093f6ced3a0282f59eab91f36c9f66add541af5a9fd97963e24adfa&"
                            )
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        [
                            "# Georgia State Roleplay Session Vote",
                            "> A session vote has been initiated! Click the *vote* button below to show our staff that you are interested in joining the session!",
                            "> Make sure to read over our rules prior to joining! Those can be found in https://discord.com/channels/1556394472445845519/1556419599384313966.",
                        ].join("\n")
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setCustomId(`vote:button_${pollSessionId}`)
                            .setLabel("Vote")
                            .setStyle(ButtonStyle.Secondary),

                        new ButtonBuilder()
                            .setCustomId(`viewvote:button_${pollSessionId}`)
                            .setLabel("View Voters")
                            .setStyle(ButtonStyle.Secondary)
                    )
                );

            const PingIds = [
                "1558632223370907717",
                "1558632223459246135",
            ];

            const channel = await client.channels.fetch(channelId);

            if (!channel || !channel.isTextBased()) {
                throw new Error("The session vote channel could not be found.");
            }

            const pollMessage = await channel.send({
                components: [
                    new ContainerBuilder().addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            PingIds.map(id => `<@&${id}>`).join(" ")
                        )
                    ),
                    container,
                ],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: {
                    roles: PingIds,
                },
            });

            client.activePollId = pollSessionId;
            client.activePollMessageId = pollMessage.id;

            if (!client.voteMap) {
                client.voteMap = new Map();
            }

            client.voteMap.set(pollSessionId, new Map());

            await interaction.editReply({
                content: "Successfully sent a session vote.",
            });

        } catch (error) {
            console.error("Error executing /ssu-vote:", error);

            await interaction.editReply({
                content: `Failed to host the session vote: ${error.message}`.slice(0, 2000),
            }).catch(console.error);
        }
    },
};
