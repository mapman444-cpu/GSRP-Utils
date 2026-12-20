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

const channelId = "1561476265691582647";
const allowedRole = "1558632223488348252";

module.exports = {
    roles: [allowedRole],

    data: new SlashCommandBuilder()
        .setName("session-start")
        .setDescription("Host a session start up."),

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
            const serverName = "Georgia State Roleplay";
            const serverOwner = "Tmcosmic.the2nd";
            const joinCode = "gsRPN";

            const headerImage =
                "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210413019207/6AB53A3F-4FBA-45A8-854B-209A1B6B48F9.png?ex=6b270a6a&is=6b25b8ea&hm=e731ba0d6093f6ced3a0282f59eab91f36c9f66add541af5a9fd97963e24adfa&";

            if (!client.voteMap) {
                client.voteMap = new Map();
            }

            const activePollId = client.activePollId;

            const voters = activePollId
                ? client.voteMap.get(activePollId)
                : null;

            const voterIds = voters
                ? [...voters.values()].map(voter => voter.userId)
                : [];

            const votersList = voterIds.length > 0
                ? voterIds.map(id => `<@${id}>`).join(", ")
                : "**No voters!**";

            const PingIds = [
                "1558632223370907717",
                "1558632223459246135",
            ];

            const container = new ContainerBuilder()
                .setAccentColor(0x37373E)
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder()
                            .setURL(headerImage)
                            .setDescription("Server Name Roleplay banner")
                    )
                )
                .addSeparatorComponents(new SeparatorBuilder())
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent([
                        "# Georgia State Roleplay Session Startup",
                        "> A server start-up has been initiated! Please ensure you have read and understood our regulations prior to joining.",
                        "",
                        "## Game Information",
                        `> **Server Name:** ${serverName}`,
                        `> **Server Owner:** ${serverOwner}`,
                        `> **Join Code:** ${joinCode}`,
                    ].join("\n"))
                )
                .addSeparatorComponents(new SeparatorBuilder())
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `## Session Voters\n${votersList}`
                    )
                )
                .addSeparatorComponents(new SeparatorBuilder())
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setLabel("Quick Join")
                            .setURL(`https://erlc.gg/join?code=${joinCode}`)
                            .setStyle(ButtonStyle.Link)
                    )
                );

            const channel = await interaction.guild.channels.fetch(channelId);

            if (!channel || !channel.isTextBased()) {
                throw new Error("The session startup channel could not be found.");
            }

            // Delete the active session vote poll.
            if (client.activePollMessageId) {
                try {
                    const pollMessage = await channel.messages.fetch(
                        client.activePollMessageId
                    );

                    await pollMessage.delete();
                } catch (error) {
                    if (error.code !== 10008) {
                        console.error(
                            "Failed to delete the session vote poll:",
                            error
                        );
                    }
                }

                client.activePollMessageId = null;
            }

            await channel.send({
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
                    users: voterIds,
                },
            });

            client.sessionStatus = "online";

            if (typeof client.refreshSessionPanel === "function") {
                await client.refreshSessionPanel();
            }

            await interaction.editReply({
                content: "Successfully hosted a session start-up!",
            });

        } catch (error) {
            console.error("Error executing /session-start:", error);

            await interaction.editReply({
                content: "The session startup encountered an error. Check the bot console.",
            }).catch(() => {});
        }
    },
};
