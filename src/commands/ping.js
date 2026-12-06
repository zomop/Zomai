const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Cek latency bot'),
  async execute(interaction) {
    const sent = await interaction.reply({ content: '🏓 Pong!', fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    const client = interaction.client;
    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle('🏓 Pong!')
      .addFields(
        { name: 'Bot Latency', value: `${latency}ms`, inline: true },
        { name: 'API Latency', value: `${interaction.client.ws.ping}ms`, inline: true },
        { name: 'Online sejak', value: client.readyAt ? `<t:${Math.floor(client.readyAt.getTime()/1000)}:R>` : 'baru nyala', inline: true },
        { name: 'Command', value: `${client.commands?.size ?? 0} siap`, inline: true },
        { name: 'Server', value: `${client.guilds?.cache?.size ?? 0}`, inline: true },
      )
      .setTimestamp();
    await interaction.editReply({ content: null, embeds: [embed] });
  },
};
