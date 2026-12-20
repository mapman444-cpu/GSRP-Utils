require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const { REST, Routes } = require("discord.js");

const commands = [];
const registeredNames = new Set();

const commandsPath = path.join(__dirname, "Commands");

if (!fs.existsSync(commandsPath)) {
    console.error("Commands folder not found.");
    process.exit(1);
}

const commandFiles = fs.readdirSync(commandsPath)
    .filter(file => file.endsWith(".js"));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);

    try {
        const command = require(filePath);

        if (!command.data || typeof command.data.toJSON !== "function") {
            console.warn(`WARNING: ${file} is missing valid command data.`);
            continue;
        }

        const commandName = command.data.name;

        if (registeredNames.has(commandName)) {
            console.warn(`Duplicate command /${commandName} skipped.`);
            continue;
        }

        registeredNames.add(commandName);
        commands.push(command.data.toJSON());

        console.log(`Loaded /${commandName}`);
    } catch (error) {
        console.error(`Failed to load Commands/${file}:`, error);
    }
}

if (!process.env.TOKEN || !process.env.CLIENT_ID || !process.env.GUILD_ID) {
    console.error("Missing TOKEN, CLIENT_ID, or GUILD_ID in .env.");
    process.exit(1);
}

if (commands.length === 0) {
    console.error("No slash commands found.");
    process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

async function deployCommands() {
    try {
        console.log(`Deploying ${commands.length} slash command(s)...`);

        await rest.put(
            Routes.applicationGuildCommands(
                process.env.CLIENT_ID,
                process.env.GUILD_ID
            ),
            { body: commands }
        );

        console.log(`Successfully deployed ${commands.length} slash command(s)!`);
    } catch (error) {
        console.error("Failed to deploy slash commands:", error);
        process.exitCode = 1;
    }
}

deployCommands();