const { Client, GatewayIntentBits, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
require('dotenv').config()

// Create a new Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const TOKEN = process.env.DISCORD_TOKEN;

client.once('clientReady', () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
  // Ignore messages from bots
  if (message.author.bot) return;

  // Command: !export #channel-name
  if (message.content.startsWith('!export')) {
    // Delete the user's command message
    setTimeout(() => message.delete().catch(console.error), 4000)
    
    const args = message.content.split(' ');
    
    // Check if user mentioned a channel
    const channelMention = message.mentions.channels.first();
    
    if (!channelMention) {
      const reply = await message.reply('YOU FOOL! 🧙‍♂️ You were just about to unleash untold devastation upon this entire discord server 🌀 You must help me focus my powers of divination into one channel at a time by specifying like this: `!export #channel-name`');
      setTimeout(() => reply.delete().catch(console.error), 5000);
      return;
    }

    // Check if bot has permission to read that channel
    if (!channelMention.permissionsFor(client.user).has(PermissionFlagsBits.ViewChannel)) {
      const reply = await message.reply('I don\'t have permission to view that channel, stop wasting my time!');
      setTimeout(() => reply.delete().catch(console.error), 5000);
      return;
    }

    const statusMsg = await message.reply('Yes I see... Many Many messages... Your information is gathering 📜');
    setTimeout(() => statusMsg.delete().catch(console.error), 5000);

    try {
      const messages = await fetchAllMessages(channelMention);
      
      // Create export folder if it doesn't exist
      const exportDir = './export';
      if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir);
      }
      
      // Format messages
      const formattedMessages = messages.map(msg => {
        return {
          id: msg.id,
          content: msg.content,
          attachments: msg.attachments.map(att => att.url),
          embeds: msg.embeds.length,
        };
      });

      // Do I want to export JSON???
/*    const filename = `${exportDir}/${channelMention.name}-${Date.now()}.json`;
      fs.writeFileSync(filename, JSON.stringify(formattedMessages, null, 2)); */

      // Also create a readable text version in export folder
      const textFilename = `${exportDir}/${channelMention.name}-${Date.now()}.txt`;
      const textContent = messages.map(msg => {
        return `${msg.content}`;
      }).join('\n');
      fs.writeFileSync(textFilename, textContent);

      const successMsg = await message.reply(`SUCCESS! 🧙‍♂️ Through my divination I found ${messages.length} messages inside of ${channelMention}!\nI have saved the information I gleamed at my place of residence.`);
      setTimeout(() => successMsg.delete().catch(console.error), 10000);
      
    } catch (error) {
      console.error('Error fetching messages:', error);
      const errorMsg = await message.reply('❌ An error occurred while fetching messages. Check the console for details.');
      setTimeout(() => errorMsg.delete().catch(console.error), 5000);
    }
  }
});

// Function to fetch all messages from a channel
async function fetchAllMessages(channel) {
  let allMessages = [];
  let lastMessageId = null;

  while (true) {
    const options = { limit: 100 };
    if (lastMessageId) {
      options.before = lastMessageId;
    }

    const messages = await channel.messages.fetch(options);
    
    if (messages.size === 0) {
      break;
    }

    allMessages = allMessages.concat(Array.from(messages.values()));
    lastMessageId = messages.last().id;

    console.log(`Fetched ${allMessages.length} messages so far...`);
  }

  // Sort messages by timestamp (oldest first)
  allMessages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

  return allMessages;
}

// Login to Discord
client.login(TOKEN);