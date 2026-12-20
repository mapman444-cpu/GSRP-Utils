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
        .setName("session-full")
        .setDescription("Send the session full message."),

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
            const timestamp = `<t:${Math.floor(Date.now() / 1000)}:R>`;

            const headerImage =
                "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210413019207/6AB53A3F-4FBA-45A8-854B-209A1B6B48F9.png?ex=6b270a6a&is=6b25b8ea&hm=e731ba0d6093f6ced3a0282f59eab91f36c9f66add541af5a9fd97963e24adfa&";

            const container = new ContainerBuilder()
                .setAccentColor(0x37373E)
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder()
                            .setURL(headerImage)
                            .setDescription("Server Name Roleplay banner")
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        [
                            "# Georgia State Roleplay Session Full",
                            `> The session has been full since **${timestamp}**.`,
                            "> Keep trying to join us for some amazing roleplays!",
                            "",
                            "> **Server Name:** Georgia State ",
                            "> **Server Owner:** Tmcosmic.the2nd",
                            "> **Join Code:** gsRPN",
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
                            .setStyle(ButtonStyle.Link)
                            .setURL("https://erlc.gg/join?code=gsRPN")
                    )
                );

            const channel = await client.channels.fetch(channelId);

            if (!channel || !channel.isTextBased()) {
                throw new Error("The session-full channel could not be found.");
            }

            await channel.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: {
                    parse: [],
                },
            });

            await interaction.editReply({
                content: "Session has been marked as full!",
            });

        } catch (error) {
            console.error("Failed to send session full message:", error);

            await interaction.editReply({
                content: "There was an error sending the session-full message. Check the bot console.",
            }).catch(() => {});
        }
    },
};
