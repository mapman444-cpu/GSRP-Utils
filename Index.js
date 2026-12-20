
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");

const {
    Client,
    Collection,
    GatewayIntentBits,
    MessageFlags,
} = require("discord.js");

// ==========================================
// DISCORD CLIENT
// ==========================================

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
});

client.commands = new Collection();
client.prefixCommands = new Collection();
client.buttonHandlers = new Collection();
client.menuHandlers = new Collection();
client.modalHandlers = new Collection();

client.config = require("./config.js");

client.voteMap = new Map();
client.completedPolls = new Set();
client.activePollId = null;

const PREFIX = "-";

const processedMessages = new Set();
const cooldowns = new Map();

// ==========================================
// LOAD PREFIX COMMANDS
// ==========================================

const messagesPath = path.join(__dirname, "Messages");

if (fs.existsSync(messagesPath)) {
    for (const file of fs.readdirSync(messagesPath).filter(file => file.endsWith(".js"))) {
        try {
            const command = require(path.join(messagesPath, file));

            if (
                !command.name ||
                (
                    typeof command.execute !== "function" &&
                    typeof command.run !== "function"
                )
            ) {
                console.warn(`Skipped Messages/${file}: missing name or execute/run.`);
                continue;
            }

            const commandName = command.name.toLowerCase();

            if (client.prefixCommands.has(commandName)) {
                console.warn(`Duplicate prefix command -${commandName} skipped.`);
                continue;
            }

            client.prefixCommands.set(commandName, command);

            console.log(`Loaded prefix command: ${PREFIX}${command.name}`);

        } catch (error) {
            console.error(`Failed to load Messages/${file}:`, error);
        }
    }
} else {
    console.warn("Messages folder not found.");
}

// ==========================================
// LOAD EVENT HANDLERS
// ==========================================

const eventsPath = path.join(__dirname, "Events");

if (fs.existsSync(eventsPath)) {
    for (const file of fs.readdirSync(eventsPath).filter(file => file.endsWith(".js"))) {
        try {
            const event = require(path.join(eventsPath, file));

            if (!event.name || typeof event.execute !== "function") {
                console.warn(`Skipped Events/${file}: expected name and execute.`);
                continue;
            }

            const handler = (...args) => event.execute(...args, client);

            if (event.once) {
                client.once(event.name, handler);
            } else {
                client.on(event.name, handler);
            }

            console.log(`Loaded event: ${event.name}`);

        } catch (error) {
            console.error(`Failed to load Events/${file}:`, error);
        }
    }
} else {
    console.warn("Events folder not found.");
}

// ==========================================
// PREFIX COMMAND HANDLER
// ==========================================

client.on("messageCreate", async message => {
    if (message.author.bot || !message.guild) return;
    if (!message.content.startsWith(PREFIX)) return;

    if (processedMessages.has(message.id)) return;

    processedMessages.add(message.id);

    setTimeout(() => {
        processedMessages.delete(message.id);
    }, 60000);

    const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
    const commandName = args.shift()?.toLowerCase();

    if (!commandName) return;

    const command = client.prefixCommands.get(commandName);
    if (!command) return;

    try {
        const allowedRoles = command.roles || [];

        if (allowedRoles.length > 0) {
            const hasPermission = allowedRoles.some(roleId =>
                message.member.roles.cache.has(roleId)
            );

            if (!hasPermission) {
                const reply = await message.reply(
                    "You do not have permission to use this command."
                );

                setTimeout(() => reply.delete().catch(() => {}), 5000);
                return;
            }
        }

        const cooldownTime = (command.cooldown || 0) * 1000;
        const cooldownKey = `${message.author.id}-${commandName}`;

        if (cooldownTime > 0) {
            const lastUsed = cooldowns.get(cooldownKey);
            const now = Date.now();

            if (lastUsed && now - lastUsed < cooldownTime) {
                const remaining = Math.ceil(
                    (cooldownTime - (now - lastUsed)) / 1000
                );

                const reply = await message.reply(
                    `Please wait **${remaining}s** before using this command again.`
                );

                setTimeout(() => reply.delete().catch(() => {}), 5000);
                return;
            }

            cooldowns.set(cooldownKey, now);

            setTimeout(() => {
                if (cooldowns.get(cooldownKey) === now) {
                    cooldowns.delete(cooldownKey);
                }
            }, cooldownTime);
        }

        if (typeof command.execute === "function") {
            await command.execute(message, client, args);
        } else if (typeof command.run === "function") {
            await command.run(client, message, args);
        }

    } catch (error) {
        console.error(`Error executing -${commandName}:`, error);

        await message.reply(
            "There was an error running this command."
        ).catch(() => {});
    }
});

// ==========================================
// LOAD SLASH COMMANDS
// ==========================================

const commandsPath = path.join(__dirname, "Commands");

if (fs.existsSync(commandsPath)) {
    for (const file of fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"))) {
        try {
            const command = require(path.join(commandsPath, file));

            if (!command.data || typeof command.execute !== "function") {
                console.warn(`Skipped Commands/${file}: missing data or execute.`);
                continue;
            }

            const commandName = command.data.name;

            if (client.commands.has(commandName)) {
                console.warn(`Duplicate slash command /${commandName} skipped.`);
                continue;
            }

            client.commands.set(commandName, command);

            console.log(`Loaded slash command: /${commandName}`);

        } catch (error) {
            console.error(`Failed to load Commands/${file}:`, error);
        }
    }
} else {
    console.warn("Commands folder not found.");
}

if (client.commands.size === 0) {
    console.warn("No slash commands were loaded.");
}

// ==========================================
// LOAD BUTTON HANDLERS
// ==========================================

const buttonsPath = path.join(__dirname, "Buttons");

if (fs.existsSync(buttonsPath)) {
    for (const file of fs.readdirSync(buttonsPath).filter(file => file.endsWith(".js"))) {
        try {
            const button = require(path.join(buttonsPath, file));

            if (!button.customID || typeof button.execute !== "function") {
                console.warn(`Skipped Buttons/${file}: missing customID or execute.`);
                continue;
            }

            if (client.buttonHandlers.has(button.customID)) {
                console.warn(`Duplicate button handler skipped: ${button.customID}`);
                continue;
            }

            client.buttonHandlers.set(button.customID, button);

            console.log(`Loaded button handler: ${button.customID}`);

        } catch (error) {
            console.error(`Failed to load Buttons/${file}:`, error);
        }
    }
} else {
    console.warn("Buttons folder not found.");
}

// ==========================================
// LOAD MENU HANDLERS
// ==========================================

const menusPath = path.join(__dirname, "Menus");

if (fs.existsSync(menusPath)) {
    for (const file of fs.readdirSync(menusPath).filter(file => file.endsWith(".js"))) {
        try {
            const menu = require(path.join(menusPath, file));

            if (!menu.customID || typeof menu.execute !== "function") {
                console.warn(`Skipped Menus/${file}: missing customID or execute.`);
                continue;
            }

            if (client.menuHandlers.has(menu.customID)) {
                console.warn(`Duplicate menu handler skipped: ${menu.customID}`);
                continue;
            }

            client.menuHandlers.set(menu.customID, menu);

            console.log(`Loaded menu handler: ${menu.customID}`);

        } catch (error) {
            console.error(`Failed to load Menus/${file}:`, error);
        }
    }
} else {
    console.warn("Menus folder not found.");
}

// ==========================================
// LOAD MODAL HANDLERS
// ==========================================

const modalsPath = path.join(__dirname, "Modals");

if (fs.existsSync(modalsPath)) {
    for (const file of fs.readdirSync(modalsPath).filter(file => file.endsWith(".js"))) {
        try {
            const modal = require(path.join(modalsPath, file));

            if (!modal.customID || typeof modal.execute !== "function") {
                console.warn(`Skipped Modals/${file}: missing customID or execute.`);
                continue;
            }

            if (client.modalHandlers.has(modal.customID)) {
                console.warn(`Duplicate modal handler skipped: ${modal.customID}`);
                continue;
            }

            client.modalHandlers.set(modal.customID, modal);

            console.log(`Loaded modal handler: ${modal.customID}`);

        } catch (error) {
            console.error(`Failed to load Modals/${file}:`, error);
        }
    }
} else {
    console.warn("Modals folder not found.");
}

// ==========================================
// INTERACTION HANDLER
// ==========================================

client.on("interactionCreate", async interaction => {

    // SLASH COMMANDS

    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);

        if (!command) {
            return interaction.reply({
                content: "This command is not loaded by the bot.",
                flags: MessageFlags.Ephemeral,
            }).catch(() => {});
        }

        try {
            const allowedRoles = command.roles || [];

            if (allowedRoles.length > 0) {
                if (!interaction.inGuild()) {
                    return interaction.reply({
                        content: "This command can only be used in a server.",
                        flags: MessageFlags.Ephemeral,
                    });
                }

                const member = await interaction.guild.members.fetch(
                    interaction.user.id
                );

                const hasPermission = allowedRoles.some(roleId =>
                    member.roles.cache.has(roleId)
                );

                if (!hasPermission) {
                    return interaction.reply({
                        content: "You do not have permission to use this command.",
                        flags: MessageFlags.Ephemeral,
                    });
                }
            }

            await command.execute(interaction, client);

        } catch (error) {
            console.error(`[INTERACTION] Failed /${interaction.commandName}:`, error);

            const reply = {
                content: "There was an error running this command. Check the bot logs.",
                flags: MessageFlags.Ephemeral,
            };

            if (interaction.deferred || interaction.replied) {
                await interaction.followUp(reply).catch(() => {});
            } else {
                await interaction.reply(reply).catch(() => {});
            }
        }

        return;
    }

    // BUTTON HANDLERS

    if (interaction.isButton()) {
        const customId = interaction.customId;

        let handler = client.buttonHandlers.get(customId);
        let args = [];

        if (!handler) {
            const separator = customId.lastIndexOf("_");

            if (separator !== -1) {
                const baseId = customId.slice(0, separator);
                const sessionId = customId.slice(separator + 1);

                handler = client.buttonHandlers.get(baseId);

                if (handler) args = [sessionId];
            }
        }

        if (!handler) {
            return interaction.reply({
                content: "This button is not configured correctly.",
                flags: MessageFlags.Ephemeral,
            }).catch(() => {});
        }

        try {
            await handler.execute(interaction, client, args);
        } catch (error) {
            console.error(`[BUTTON] Error handling ${customId}:`, error);

            const reply = {
                content: "There was an error processing this button.",
                flags: MessageFlags.Ephemeral,
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(reply).catch(() => {});
            } else {
                await interaction.reply(reply).catch(() => {});
            }
        }

        return;
    }

    // STRING SELECT MENUS

    if (interaction.isStringSelectMenu()) {
        const handler = client.menuHandlers.get(interaction.customId);

        if (!handler) {
            return interaction.reply({
                content: "This menu is not configured correctly.",
                flags: MessageFlags.Ephemeral,
            }).catch(() => {});
        }

        try {
            await handler.execute(interaction, client, []);
        } catch (error) {
            console.error(`[MENU] Error handling ${interaction.customId}:`, error);

            const reply = {
                content: "There was an error processing this selection.",
                flags: MessageFlags.Ephemeral,
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(reply).catch(() => {});
            } else {
                await interaction.reply(reply).catch(() => {});
            }
        }

        return;
    }

    // MODAL SUBMISSIONS

    if (interaction.isModalSubmit()) {
        const customId = interaction.customId;

        let handler = client.modalHandlers.get(customId);
        let args = [];

        // Match dynamic IDs:
        // support:ticketreason_general
        // support:ticketreason_highranking
        // support:ticketreason_department

        if (!handler) {
            const separator = customId.lastIndexOf("_");

            if (separator !== -1) {
                const baseId = customId.slice(0, separator);
                const type = customId.slice(separator + 1);

                handler = client.modalHandlers.get(baseId);

                if (handler) {
                    args = [type];
                }
            }
        }

        if (!handler) {
            console.error(`[MODAL] No handler found for: ${customId}`);

            return interaction.reply({
                content: "This form is not configured correctly.",
                flags: MessageFlags.Ephemeral,
            }).catch(() => {});
        }

        try {
            await handler.execute(interaction, client, args);

        } catch (error) {
            console.error(`[MODAL] Error handling ${customId}:`, error);

            const reply = {
                content: "There was an error submitting your support ticket. Please contact staff.",
                flags: MessageFlags.Ephemeral,
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(reply).catch(() => {});
            } else {
                await interaction.reply(reply).catch(() => {});
            }
        }

        return;
    }
});

// ==========================================
// MONGODB EVENTS
// ==========================================

mongoose.connection.on("connected", () => {
    console.log("Connected to MongoDB.");
});

mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected.");
});

mongoose.connection.on("error", error => {
    console.error("MongoDB connection error:", error.message);
});

// ==========================================
// DISCORD CLIENT ERRORS
// ==========================================

client.on("error", error => {
    console.error("Discord client error:", error);
});

// ==========================================
// START BOT
// ==========================================

async function startBot() {
    if (!process.env.MONGO_URI) {
        console.error("Missing MONGO_URI in your environment variables.");
        process.exit(1);
    }

    if (!process.env.TOKEN) {
        console.error("Missing TOKEN in your environment variables.");
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 15000,
        });

        console.log("MongoDB connection established.");

        await client.login(process.env.TOKEN);

    } catch (error) {
        console.error("Failed to start the bot:", error);
        process.exit(1);
    }
}

// ==========================================
// BOT READY
// ==========================================

client.once("clientReady", () => {
    console.log(`Logged in as ${client.user.tag}`);
    console.log(`Loaded ${client.prefixCommands.size} prefix command(s).`);
    console.log(`Loaded ${client.commands.size} slash command(s).`);
    console.log(`Loaded ${client.buttonHandlers.size} button handler(s).`);
    console.log(`Loaded ${client.menuHandlers.size} menu handler(s).`);
    console.log(`Loaded ${client.modalHandlers.size} modal handler(s).`);
});

startBot();
