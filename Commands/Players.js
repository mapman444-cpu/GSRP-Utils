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

require("dotenv").config();

const bannerImage =
    "https://cdn.discordapp.com/attachments/1558632228488216614/1584339825803268158/l.png?ex=6b29aaf2&is=6b285972&hm=655aa7ed42992dd7698e60036c2d567afa342d9d30cb4abb7995bce6ac6dd4d3&";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("playercount")
        .setDescription("View Georgia State Roleplay Ingame player count"),

    async execute(interaction, client) {
        await interaction.deferReply();

        try {
            if (!process.env.PRC_KEY) {
                throw new Error("PRC_KEY is missing from the .env file.");
            }

            const response = await fetch(
                "https://api.erlc.gg/v2/server?Players=true",
                {
                    method: "GET",
                    headers: {
                        "server-key": process.env.PRC_KEY,
                    },
                }
            );

            if (!response.ok) {
                const error = await response.text();

                console.error(
                    "ERLC API Error:",
                    response.status,
                    error
                );

                return interaction.editReply({
                    content: `ERLC API Error: HTTP ${response.status}`,
                });
            }

            const data = await response.json();

            const players = Array.isArray(data.Players)
                ? data.Players
                : [];

            const playerList = players.length
                ? players.map((player, index) => {
                    const username = (player.Player || "Unknown")
                        .split(":")[0];

                    const team = player.Team || "Unknown";

                    return `${index + 1}. **${username}**  -  ${team}`;
                }).join("\n")
                : "There are currently no players in the server.";

            const sessionOnline =
                client.sessionStatus === "online";

            const statusButton = new ButtonBuilder()
                .setCustomId("playercount-session-status")
                .setLabel(
                    sessionOnline
                        ? "Session Online"
                        : "Session Offline"
                )
                .setStyle(
                    sessionOnline
                        ? ButtonStyle.Success
                        : ButtonStyle.Danger
                )
                .setDisabled(true);

            const container = new ContainerBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        "## Ingame player count"
                    ),
                    new TextDisplayBuilder().setContent(
                        playerList
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                )
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder()
                            .setURL(bannerImage)
                            .setDescription(
                                "Georgia State Roleplay banner"
                            )
                    )
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        statusButton
                    )
                );

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
            });

        } catch (error) {
            console.error("Player Count Error:", error);

            return interaction.editReply({
                content:
                    "An unexpected error occurred while fetching the player list.",
            });
        }
    },
};