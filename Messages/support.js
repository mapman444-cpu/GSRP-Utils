
const {
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    SeparatorBuilder,
    MessageFlags,
} = require("discord.js");

const STAFF_ROLES = ["1558632223530422429"];
const SUPPORT_CHANNEL_ID = "1558632225023459334";

const BANNER = "https://cdn.discordapp.com/attachments/1578665337497591869/1580356210056626438/ED7C64AD-26F6-483F-A7DB-C3155EEF01CE.png?ex=6b1fca2a&is=6b1e78aa&hm=4c825c23405a061c84e8dfb7ce33564c8678c2c6fa1eec9300bef499358f84ba&animated=true";

// Prevent the same Discord message from executing twice.
const processedMessages = new Set();

// Prevent rapid repeated commands from the same user.
const activeUsers = new Set();

module.exports = {
    name: "support",
    description: "Send the support ticket panel to the support channel.",
    cooldown: 3,

    execute: async function (message, client, args) {

        console.log("[SUPPORT DEBUG] Command received:", {
            messageId: message.id,
            processId: process.pid,
            author: message.author.tag,
        });

        if (processedMessages.has(message.id)) {
            console.log("[SUPPORT DEBUG] Duplicate message blocked.");
            return;
        }

        processedMessages.add(message.id);

        if (activeUsers.has(message.author.id)) {
            console.log("[SUPPORT DEBUG] User cooldown blocked.");
            return;
        }

        activeUsers.add(message.author.id);

        try {
            // Permission check
            if (!message.member.roles.cache.some(role =>
                STAFF_ROLES.includes(role.id)
            )) {
                const reply = await message.reply(
                    "You do not have permission to use this command."
                );

                setTimeout(() => {
                    reply.delete().catch(() => {});
                }, 5000);

                return;
            }

            // Delete the command message
            await message.delete().catch(() => {});

            // Fetch support channel
            const supportChannel = await client.channels.fetch(
                SUPPORT_CHANNEL_ID
            ).catch(() => null);

            if (!supportChannel || !supportChannel.isTextBased()) {
                console.error("[SUPPORT] Support channel not found.");
                return;
            }

            // Build support panel
            const container = new ContainerBuilder()
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder().setURL(BANNER)
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setDivider(false)
                )
                .addTextDisplayComponents(text =>
                    text.setContent(
                        "# Welcome to Georgia State Roleplay Support Center!\n\n" +
                        "> Please select the support type from our menu below. Before opening your ticket, please think about if this is the correct support type for your inquiry.\n\n" +
                        "> Thank you in advance\n" +
                        "> **Georgia State Roleplay Support Team**"
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder()
                        .setDivider(true)
                        .setSpacing(1)
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new StringSelectMenuBuilder()
                            .setCustomId("support:menu")
                            .setPlaceholder("Select support type.")
                            .addOptions(
                                new StringSelectMenuOptionBuilder()
                                    .setLabel("General Support")
                                    .setValue("general"),

                                new StringSelectMenuOptionBuilder()
                                    .setLabel("High Rank Support")
                                    .setValue("highranking"),

                                new StringSelectMenuOptionBuilder()
                                    .setLabel("Department Support")
                                    .setValue("department")
                            )
                    )
                );

            console.log("[SUPPORT] Sending panel...");

            // Send exactly one panel from this execution.
            const sent = await supportChannel.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
            });

            console.log("[SUPPORT SENT]", {
                messageId: sent.id,
                channelId: sent.channelId,
                processId: process.pid,
            });

        } catch (error) {
            console.error("[SUPPORT ERROR]", error);

            await message.channel.send(
                "There was an error sending the support panel."
            ).catch(() => {});

        } finally {
            setTimeout(() => {
                activeUsers.delete(message.author.id);
            }, 3000);
        }
    },
};
