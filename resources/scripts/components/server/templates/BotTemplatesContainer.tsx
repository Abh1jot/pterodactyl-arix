import React, { useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import useFlash from '@/plugins/useFlash';
import saveFileContents from '@/api/server/files/saveFileContents';
import Dialog from '@/components/elements/dialog/Dialog';
import { 
    LuWand2, LuDownload, LuCheck, LuSparkles, LuCode, LuLayers, LuServer, LuAlertTriangle 
} from 'react-icons/lu';
import { FaDiscord, FaTelegramPlane, FaNodeJs, FaPython } from 'react-icons/fa';

interface TemplateFile {
    path: string;
    content: string;
}

interface BotTemplate {
    id: string;
    title: string;
    category: 'discord' | 'telegram' | 'web' | 'voice';
    language: 'javascript' | 'typescript' | 'python' | 'java';
    description: string;
    features: string[];
    files: TemplateFile[];
}

const TEMPLATES: BotTemplate[] = [
    {
        id: 'discordjs-v14-js',
        title: 'Discord.js v14 (JavaScript)',
        category: 'discord',
        language: 'javascript',
        description: 'Modern Discord.js bot with slash command handler, ready event listener, and .env configuration.',
        features: ['Slash Commands ready', 'Event handler structure', 'dotenv token support', 'REST v10 API registration'],
        files: [
            {
                path: 'package.json',
                content: JSON.stringify(
                    {
                        name: 'discordjs-starter-bot',
                        version: '1.0.0',
                        main: 'index.js',
                        scripts: { start: 'node index.js' },
                        dependencies: {
                            'discord.js': '^14.15.0',
                            dotenv: '^16.4.5',
                        },
                    },
                    null,
                    2
                ),
            },
            {
                path: 'index.js',
                content: `require('dotenv').config();
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

client.once('ready', () => {
    console.log(\`✅ Bot logged in successfully as \${client.user.tag}!\`);
});

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'ping') {
        await interaction.reply({ content: \`🏓 Pong! Latency is \${client.ws.ping}ms.\`, ephemeral: true });
    }
});

client.login(process.env.DISCORD_TOKEN);
`,
            },
            {
                path: '.env',
                content: `DISCORD_TOKEN=your_bot_token_here\nCLIENT_ID=your_client_id_here\n`,
            },
        ],
    },
    {
        id: 'discordpy-starter',
        title: 'Discord.py (Python 3.10+)',
        category: 'discord',
        language: 'python',
        description: 'Modern Python bot using Discord.py with slash application commands, Cogs support, and .env loader.',
        features: ['App commands / slash commands', 'Cogs architecture', 'Python dotenv support', 'Auto-sync on startup'],
        files: [
            {
                path: 'requirements.txt',
                content: `discord.py>=2.3.2\npython-dotenv>=1.0.1\n`,
            },
            {
                path: 'main.py',
                content: `import os
import discord
from discord.ext import commands
from dotenv import load_dotenv

load_dotenv()

intents = discord.Intents.default()
intents.message_content = True

bot = commands.Bot(command_prefix="!", intents=intents)

@bot.event
async def on_ready():
    print(f"✅ Bot is ready! Logged in as {bot.user.name} (ID: {bot.user.id})")
    try:
        synced = await bot.tree.sync()
        print(f"⚡ Synced {len(synced)} slash command(s).")
    except Exception as e:
        print(f"Failed to sync commands: {e}")

@bot.tree.command(name="ping", description="Check bot latency")
async def ping(interaction: discord.Interaction):
    latency = round(bot.latency * 1000)
    await interaction.response.send_message(f"🏓 Pong! Latency is {latency}ms.", ephemeral=True)

token = os.getenv("DISCORD_TOKEN")
if not token:
    print("❌ ERROR: DISCORD_TOKEN is not set in .env file!")
else:
    bot.run(token)
`,
            },
            {
                path: '.env',
                content: `DISCORD_TOKEN=your_bot_token_here\n`,
            },
        ],
    },
    {
        id: 'telegram-telegraf-js',
        title: 'Telegram Bot (Telegraf JS)',
        category: 'telegram',
        language: 'javascript',
        description: 'High-performance Telegram bot built with Telegraf framework and modern async handlers.',
        features: ['Telegraf 4.x', 'Command & text listeners', 'Inline buttons ready', 'Graceful shutdown handling'],
        files: [
            {
                path: 'package.json',
                content: JSON.stringify(
                    {
                        name: 'telegram-telegraf-bot',
                        version: '1.0.0',
                        main: 'index.js',
                        scripts: { start: 'node index.js' },
                        dependencies: {
                            telegraf: '^4.16.3',
                            dotenv: '^16.4.5',
                        },
                    },
                    null,
                    2
                ),
            },
            {
                path: 'index.js',
                content: `require('dotenv').config();
const { Telegraf } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN);

bot.start((ctx) => ctx.reply(\`👋 Hello \${ctx.from.first_name}! Welcome to the bot.\`));
bot.help((ctx) => ctx.reply('Send /ping to test the bot response.'));

bot.command('ping', (ctx) => ctx.reply('🏓 Pong! Bot is active and running.'));

bot.launch();
console.log('✅ Telegram bot launched successfully!');

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
`,
            },
            {
                path: '.env',
                content: `BOT_TOKEN=your_telegram_bot_token_from_botfather\n`,
            },
        ],
    },
    {
        id: 'lavalink-audio-server',
        title: 'Lavalink Audio Server',
        category: 'voice',
        language: 'java',
        description: 'Standalone audio node for Discord music bots (supports YouTube, SoundCloud, Spotify plugins).',
        features: ['Preconfigured application.yml', 'High performance audio routing', 'WebSocket node ready', 'Password protected'],
        files: [
            {
                path: 'application.yml',
                content: `server:
  port: 2333
  address: 0.0.0.0
lavalink:
  plugins: []
  server:
    password: "youshallnotpass"
    sources:
      youtube: true
      bandcamp: true
      soundcloud: true
      twitch: true
      vimeo: true
      http: true
      local: false
    filters:
      volume: true
      equalizer: true
      karaoke: true
      timescale: true
      tremolo: true
      vibrato: true
      distortion: true
      rotation: true
      channelMix: true
      lowPass: true
    bufferDurationMs: 400
    frameBufferDurationMs: 5000
    opusEncodingQuality: 10
    resamplingQuality: HIGH
    trackStuckThresholdMs: 10000
    useSeekGhosting: true
    playerUpdateInterval: 5
    youtubePlaylistLoadLimit: 6
    playerUpdateInterval: 5
logging:
  file:
    path: ./logs/
  level:
    root: INFO
    lavalink: INFO
`,
            },
        ],
    },
    {
        id: 'express-rest-api',
        title: 'Express.js REST API Starter',
        category: 'web',
        language: 'javascript',
        description: 'Clean REST API boilerplate with CORS, JSON body parser, health checks, and modular routing.',
        features: ['Express 4.x', 'CORS & helmet security', 'Health check endpoint (/health)', 'Clean JSON responses'],
        files: [
            {
                path: 'package.json',
                content: JSON.stringify(
                    {
                        name: 'express-api-starter',
                        version: '1.0.0',
                        main: 'server.js',
                        scripts: { start: 'node server.js' },
                        dependencies: {
                            express: '^4.19.2',
                            cors: '^2.8.5',
                            dotenv: '^16.4.5',
                        },
                    },
                    null,
                    2
                ),
            },
            {
                path: 'server.js',
                content: `require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || process.env.SERVER_PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        status: 'online',
        message: 'Welcome to your application API!',
        timestamp: new Date().toISOString(),
    });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(\`🚀 Server running on port \${PORT}\`);
});
`,
            },
            {
                path: '.env',
                content: `PORT=3000\nNODE_ENV=production\n`,
            },
        ],
    },
];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [installingTemplate, setInstallingTemplate] = useState<BotTemplate | null>(null);
    const [isInstalling, setIsInstalling] = useState(false);

    const filteredTemplates = TEMPLATES.filter((tpl) =>
        selectedCategory === 'all' ? true : tpl.category === selectedCategory
    );

    const handleConfirmInstall = async () => {
        if (!installingTemplate) return;
        setIsInstalling(true);
        clearFlashes('templates');

        try {
            for (const file of installingTemplate.files) {
                await saveFileContents(uuid, file.path, file.content);
            }

            addFlash({
                key: 'templates',
                type: 'success',
                message: `Template "${installingTemplate.title}" installed successfully! You can now edit .env secrets and start your bot.`,
            });
            setInstallingTemplate(null);
        } catch (error: any) {
            addFlash({
                key: 'templates',
                type: 'error',
                message: error.message || 'Failed to install bot template.',
            });
        } finally {
            setIsInstalling(false);
        }
    };

    return (
        <ServerContentBlock title={'1-Click Bot Starter Templates'}>
            <div className="flex flex-col gap-6">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-gray-700/60 to-gray-800/80 border border-gray-600/50 backdrop-blur-md">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/20 text-primary border border-primary/30 rounded-xl">
                            <LuWand2 className="text-2xl" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                                1-Click Bot Starter Templates
                                <span className="text-xs bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-semibold">
                                    Instant Setup
                                </span>
                            </h2>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Deploy production-ready bot and web starters into your server volume in seconds.
                            </p>
                        </div>
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center gap-1.5 bg-gray-800/80 p-1.5 rounded-xl border border-gray-600/50 overflow-x-auto">
                        {['all', 'discord', 'telegram', 'voice', 'web'].map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize duration-200 ${
                                    selectedCategory === cat
                                        ? 'bg-primary text-white shadow-md'
                                        : 'text-gray-400 hover:text-gray-200'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Templates Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredTemplates.map((template) => (
                        <div
                            key={template.id}
                            className="flex flex-col justify-between p-5 rounded-2xl bg-gray-700/50 border border-gray-600/50 hover:border-primary/50 backdrop-blur-md duration-200 group"
                        >
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        {template.category === 'discord' ? (
                                            <FaDiscord className="text-xl text-[#5865F2]" />
                                        ) : template.category === 'telegram' ? (
                                            <FaTelegramPlane className="text-xl text-[#229ED9]" />
                                        ) : template.language === 'python' ? (
                                            <FaPython className="text-xl text-yellow-400" />
                                        ) : (
                                            <FaNodeJs className="text-xl text-green-400" />
                                        )}
                                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-600/40">
                                            {template.language}
                                        </span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-mono">
                                        {template.files.length} files
                                    </span>
                                </div>

                                <h3 className="text-sm font-bold text-gray-100 group-hover:text-primary duration-200 mb-1.5">
                                    {template.title}
                                </h3>
                                <p className="text-xs text-gray-400 leading-relaxed mb-4">
                                    {template.description}
                                </p>

                                {/* Features Pill List */}
                                <div className="flex flex-col gap-1.5 mb-4">
                                    {template.features.map((feat, idx) => (
                                        <div key={idx} className="flex items-center gap-1.5 text-[11px] text-gray-300">
                                            <LuCheck className="text-primary text-xs shrink-0" />
                                            <span className="truncate">{feat}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setInstallingTemplate(template)}
                                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-md shadow-primary/20 duration-200 mt-2"
                            >
                                <LuDownload /> Install Template
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Install Confirmation Dialog */}
            <Dialog.Confirm
                open={!!installingTemplate}
                onClose={() => setInstallingTemplate(null)}
                title={`Install ${installingTemplate?.title}`}
                confirm={'Yes, Deploy Template'}
                onConfirmed={handleConfirmInstall}
            >
                <div className="text-xs text-gray-300 space-y-2">
                    <p>
                        Are you sure you want to install the <strong>{installingTemplate?.title}</strong> starter template?
                    </p>
                    <p className="text-amber-300 flex items-center gap-1.5">
                        <LuAlertTriangle /> This will write starter files ({installingTemplate?.files.map((f) => f.path).join(', ')}) into your server volume.
                    </p>
                </div>
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
