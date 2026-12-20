const {
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MediaGalleryBuilder,
  MessageFlags,
} = require("discord.js");

const cooldowns = new Map();
const COOLDOWN_TIME = 3000; // 3 seconds
const REQUIRED_VOTES = 10;

const HEADER_IMAGE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAJCAYAAABT2S4KAAAEvElEQVR4AQCBAH7/AERPtf9DT7b/Qk64/0FOu/8/Tb7/PEzC/zlLxv83Scr/NEjP/zFH1P8uRtj/LEXc/ypE4P8oQ+P/J0Ll/yZC5/8mQuf/J0Ln/yhD5v8qQ+T/LETi/y9F3/8xRtz/NEfY/zdI1f86SdH/PUvN/z9Myv9CTMj/Q03F/0RNxP9FTsP/AIEAfv8ATlWm/01Vp/9MVaj/SlSr/0hTrv9GUrL/Q1G2/0BQu/89Tr//Ok3E/zhMyP81S8z/M0rQ/zJJ0/8xSdX/MEjX/zBI1/8xSdf/MknW/zRK1f82S9L/OEzP/ztNzP8+Tsj/QU/F/0RQwf9HUb7/SVK6/0xTuP9NVLb/TlS0/09Us/8AgQB+/wBcX47/XF6P/1pekP9ZXZP/V1yW/1Rbmv9SWp7/T1mj/0xYp/9JV6z/R1aw/0RVtP9CVLj/QVO7/0BTvf8/Ur7/P1K//0BTv/9BU77/Q1S8/0VVuv9IVrf/Sle0/01YsP9RWaz/VFup/1Zcpf9ZXaL/W16f/11enf9eX5v/Xl+b/wCBAH7/AGlnef9oZ3r/Z2Z7/2Zmfv9kZYH/YWSF/19jif9cYo3/WWCS/1Zfl/9UXpv/UV2f/09do/9OXKX/TVyo/0xbqf9NXKr/TVyp/09cqP9RXaf/U16k/1Vfof9YYJ7/W2Ka/15jlv9hZJP/ZGWP/2dmjP9pZ4n/a2iH/2xphv9saYX/AIEAfv8Abmpw/25qcf9sanP/a2l1/2loef9mZ3z/ZGaB/2Flhf9eZIr/XGOO/1likv9XYZb/VWCa/1Ngnf9TYJ//UmCg/1Jgof9TYKH/VWGg/1dinv9ZY5v/W2SY/15llf9iZpH/ZWiN/2hpiv9raob/bWuD/29sgP9xbX7/cm58/3NufP8AgQB+/wBpZ3n/aGd6/2dme/9mZn7/ZGWB/2Jkhf9fY4n/XGKN/1lhkv9XYJb/VF+b/1Jenv9QXqL/T12l/05dp/9OXaj/Tl2p/09eqP9QX6f/UmCl/1Vho/9XYqD/WmOc/15lmf9hZpX/ZGeR/2dpjv9paor/bGuI/21shf9vbIT/b2yD/wCBAH7/AFxfjv9cXo//W16Q/1lek/9XXZb/VVya/1Jbnv9QWqL/TVmn/0pYq/9IV6//Rlez/0RWt/9DVrr/QlW8/0JWvf9CVr3/Q1a9/0RXvP9GWLr/SVm4/0xbtP9PXLH/Ul6t/1Vfqf9YYab/W2Ki/15jn/9gZJz/YmWa/2NlmP9kZpf/AIEAfv8ATlWm/01Vp/9MVaj/SlSr/0hTrv9GU7L/RFK2/0FRuv8+UL//PE/D/zlOx/83Tcv/Nk3P/zRN0f80TdP/M03V/zRN1f81TtX/Nk/U/zhQ0v87Uc//PlLM/0FUyf9EVcX/R1fB/0pYvf9NWrn/UFu2/1Jcs/9UXbH/VV2w/1Zdr/8BgQB+/wBET7X/RE+2/0JPuP9BTrr/P02+/z1Nwf86TMX/OEvK/zVKzv8ySdP/MEjX/y5H2/8sR97/K0fh/ypH4/8qR+T/Kkfl/ytI5P8tSeP/L0rh/zJL3/80Tdv/OE7Y/ztQ1P8+UdD/QVPM/0RUyf9HVcb/SVbD/0tXwf9MWL//TVi+/4V9m9j22UwqAAAAAElFTkSuQmCC";

const CHANNEL_ID = "1561476265691582647";

const ROLE_IDS = [
  "1558632223459246135",
  "1558632223370907717",
];

function buildVotePanel(sessionId, count, hasVoted) {
  return new ContainerBuilder()
    .setAccentColor(0x37373E)
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(item =>
        item.setURL(HEADER_IMAGE)
      )
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent([
        "# Georgia State Roleplay Session Vote",
        "> A session vote has been initiated! Please click the *vote* button to show our staff that you are interested in joining the session!",
        "> Make sure to read over our rules prior to joining! Those can be found in ",
      ].join("\n"))
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`vote:button_${sessionId}`)
          .setLabel(`${count}/${REQUIRED_VOTES}`)
          .setStyle(
            hasVoted ? ButtonStyle.Success : ButtonStyle.Secondary
          ),
        new ButtonBuilder()
          .setCustomId(`viewvote:button_${sessionId}`)
          .setLabel(`View Voters (${count})`)
          .setStyle(ButtonStyle.Secondary)
      )
    );
}

module.exports = {
  customID: "vote:button",

  execute: async function (interaction, client, args) {
    const sessionId = args[0];

    if (!sessionId) {
      return interaction.reply({
        content: "Unable to identify this session vote.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const userId = interaction.user.id;
    const now = Date.now();
    const expiresAt = cooldowns.get(userId);

    if (expiresAt && now < expiresAt) {
      return interaction.reply({
        content: `You are on **cooldown**. Please try again <t:${Math.floor(expiresAt / 1000)}:R>.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    cooldowns.set(userId, now + COOLDOWN_TIME);

    setTimeout(() => {
      if (cooldowns.get(userId) === now + COOLDOWN_TIME) {
        cooldowns.delete(userId);
      }
    }, COOLDOWN_TIME);

    if (!client.voteMap) {
      client.voteMap = new Map();
    }

    if (!client.voteMap.has(sessionId)) {
      client.voteMap.set(sessionId, new Map());
    }

    const sessionVotes = client.voteMap.get(sessionId);
    const hasVoted = sessionVotes.has(userId);

    if (hasVoted) {
      sessionVotes.delete(userId);
    } else {
      sessionVotes.set(userId, {
        userId,
        timestamp: Date.now(),
      });
    }

    // Keep the active poll ID synchronized with the poll being voted on.
    client.activePollId = sessionId;

    const count = sessionVotes.size;

    try {
      await interaction.update({
        components: [
          ...(interaction.message.components.length > 1
            ? [interaction.message.components[0]]
            : []),
          buildVotePanel(sessionId, count, !hasVoted),
        ],
        flags: MessageFlags.IsComponentsV2,
      });

      await interaction.followUp({
        content: hasVoted
          ? "**Successfully** removed your vote!"
          : "**Successfully** counted your vote!",
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error("Error updating the vote panel:", error);
      return;
    }

    if (count < REQUIRED_VOTES) {
      return;
    }

    if (!client.completedPolls) {
      client.completedPolls = new Set();
    }

    if (client.completedPolls.has(sessionId)) {
      return;
    }

    client.completedPolls.add(sessionId);

    const votersList = [...sessionVotes.values()]
      .map(voter => `<@${voter.userId}>`)
      .join(", ") || "**No voters!**";

    const serverName = "Georgia State Roleplay";
    const serverOwner = "Tmcosmic.the2nd";
    const joinCode = "gsRPN";

    const startupContainer = new ContainerBuilder()
      .setAccentColor(0x37373E)
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(item =>
          item.setURL(HEADER_IMAGE)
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
            .setURL("")
            .setStyle(ButtonStyle.Link)
        )
      );

    try {
      const channel = await interaction.client.channels.fetch(CHANNEL_ID);

      if (!channel || !channel.isTextBased()) {
        throw new Error("The session startup channel could not be found.");
      }

      const voterIds = [...sessionVotes.values()]
        .map(voter => voter.userId);

      await channel.send({
        components: [
          new ContainerBuilder().addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              ROLE_IDS.map(id => `<@&${id}>`).join(" ")
            )
          ),
          startupContainer,
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: {
          roles: ROLE_IDS,
          users: voterIds,
        },
      });

      client.sessionStatus = "online";

      if (typeof client.refreshSessionPanel === "function") {
        await client.refreshSessionPanel();
      }

      client.voteMap.delete(sessionId);

      if (client.activePollId === sessionId) {
        client.activePollId = null;
      }
    } catch (error) {
      console.error("Failed to send the session startup announcement:", error);
      client.completedPolls.delete(sessionId);
    }
  },
};
