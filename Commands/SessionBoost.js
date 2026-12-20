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

const channelId = "1561476265691582647";
const allowedRole = "1558632223488348252";

module.exports = {
    roles: [allowedRole],

    data: new SlashCommandBuilder()
        .setName("session-boost")
        .setDescription("Sends a boost ping."),

    async execute(interaction, client) {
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
            const headerImage =
                "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210413019207/6AB53A3F-4FBA-45A8-854B-209A1B6B48F9.png?ex=6b270a6a&is=6b25b8ea&hm=e731ba0d6093f6ced3a0282f59eab91f36c9f66add541af5a9fd97963e24adfa&";

            const container = new ContainerBuilder()
                .setAccentColor(0x37373E)
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        item => item.setURL(headerImage)
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        [
                            "# Georgia State Roleplay Session Boost",
                            "> The in-game server count is currently **low**.",
                            "> Join up to skip the queue and participate in some amazing roleplays!",
                        ].join("\n")
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setLabel("Quick Join")
                            .setURL("https://erlc.gg/join?code=gsRPN")
                            .setStyle(ButtonStyle.Link)
                    )
                );

            const PingIds = [
                "1558632223370907717", 
                "1558632223459246135"
            ];

            const channel = await client.channels.fetch(channelId);

            if (!channel || !channel.isTextBased()) {
                throw new Error("The session boost channel could not be found.");
            }

            await channel.send({
                components: [
                    new ContainerBuilder()
                        .addTextDisplayComponents(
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

            await interaction.editReply({
                content: "Successfully sent a session boost!",
            });

        } catch (error) {
            console.error("Error executing /session-boost:", error);

            await interaction.editReply({
                content: "There was an error sending the session boost. Check the bot console.",
            }).catch(() => {});
        }
    },
};
