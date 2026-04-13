require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const adminPassword = await bcrypt.hash('ltm@admin2024', 12);
  const memberPassword = await bcrypt.hash('ltm@demo2024', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@ltm.in' },
    update: {},
    create: { email: 'admin@ltm.in', password: adminPassword, name: 'Anand Mohan', username: 'anand', role: 'ADMIN', department: 'Leadership', title: 'Founder & CEO' }
  });

  const members = [
    { email: 'vineeth@ltm.in', name: 'Vineeth Kumar', username: 'vineeth', department: 'Pint AI Labs', title: 'AI Video Lead' },
    { email: 'bhavya@ltm.in', name: 'Bhavya Reddy', username: 'bhavya', department: 'Creative', title: 'Graphic Design Lead' },
    { email: 'siri@ltm.in', name: 'Siri Nair', username: 'siri', department: 'LTM Digital', title: 'Digital Marketing Head' },
    { email: 'demo@ltm.in', name: 'Demo User', username: 'demo', department: 'General', title: 'Team Member' }
  ];

  const createdMembers = await Promise.all(members.map(m =>
    prisma.user.upsert({
      where: { email: m.email },
      update: {},
      create: { ...m, password: memberPassword }
    })
  ));

  const defaultChannels = [
    { name: 'general', description: 'Company-wide announcements and discussions' },
    { name: 'random', description: 'Non-work banter and fun stuff' },
    { name: 'pint-ai-labs', description: 'AI R&D, platform builds, experiments' },
    { name: 'mediaverse', description: 'Education vertical — academy, courses, campaigns' },
    { name: 'ltm-digital', description: 'Performance marketing, campaigns, analytics' },
    { name: 'pint-studios', description: 'Studio operations, shoots, content farm' },
    { name: 'leadership', description: 'Leadership team discussions', isPrivate: true }
  ];

  for (const ch of defaultChannels) {
    const channel = await prisma.channel.upsert({
      where: { name: ch.name },
      update: {},
      create: { name: ch.name, description: ch.description, isPrivate: ch.isPrivate || false }
    });

    const allUsers = [admin, ...createdMembers];
    const isLeadership = ch.name === 'leadership';

    for (const user of allUsers) {
      if (isLeadership && user.role !== 'ADMIN') continue;
      await prisma.channelMember.upsert({
        where: { userId_channelId: { userId: user.id, channelId: channel.id } },
        update: {},
        create: { userId: user.id, channelId: channel.id, isAdmin: user.role === 'ADMIN' }
      });
    }

    await prisma.message.create({
      data: {
        content: `Welcome to #${ch.name}! 👋 This is the beginning of this channel.`,
        senderId: admin.id,
        channelId: channel.id
      }
    });
  }

  console.log('✅ Seed complete!');
  console.log('\nDefault Credentials:');
  console.log('  Admin: admin@ltm.in / ltm@admin2024');
  console.log('  Member: demo@ltm.in / ltm@demo2024');
}

main().catch(console.error).finally(() => prisma.$disconnect());
