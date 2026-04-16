import { PrismaClient, Severity, FlowRate, LeakCategory, Status } from '@prisma/client';

const prisma = new PrismaClient();

const MUMBAI_BOUNDS = {
  north: 19.2812,
  south: 18.8934,
  east: 72.9789,
  west: 72.7764
};

const ADDRESSES = [
  'Bandra West, near Linking Road',
  'Andheri East, SV Road',
  'Dadar West, Shivaji Park',
  'Worli Sea Face',
  'Colaba Causeway',
  'Powai Lake Road',
  'Juhu Beach Road',
  'Goregaon East, near Phoenix Mall',
  'Malad West, Marve Road',
  'Borivali National Park Road',
  'Kurla West, LBS Marg',
  'Vikhroli East, near station',
  'Chembur, Sion Link Road',
  'Ghatkopar West, near station',
  'Mulund East, LBS Marg',
  'Thane West, Ghodbunder Road',
  'Navi Mumbai, Vashi',
  'Kandivali East, near Metro',
  'Santacruz West, Airport Road',
  'Lower Parel, near Mill'
];

const NAMES = [
  'Rajesh Kumar', 'Priya Sharma', 'Amit Patel', 'Sneha Desai',
  'Vikram Singh', 'Anita Joshi', 'Rahul Verma', 'Neha Gupta',
  'Suresh Reddy', 'Kavita Iyer', 'Deepak Shah', 'Pooja Nair',
  'Arjun Mehta', 'Ritu Kapoor', 'Sanjay Kulkarni'
];

function randomInRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

async function main() {
  console.log('🌱 Starting seed...\n');

  // ✅ FIXED: Clear ALL data including authority users
  console.log('🗑️  Clearing existing data...');
  await prisma.leakUpvote.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.statusHistory.deleteMany();
  await prisma.leak.deleteMany();
  await prisma.cluster.deleteMany();
  await prisma.crew.deleteMany(); // ✅ Clear crews
  await prisma.user.deleteMany(); // ✅ Clear ALL users (including authority)
  await prisma.oTP.deleteMany();
  console.log('✅ Cleared\n');

  // Create citizen users
  console.log('👥 Creating users...');
  const users = [];
  for (let i = 0; i < 15; i++) {
    const user = await prisma.user.create({
      data: {
        name: NAMES[i],
        email: `user${i + 1}@aquaguard.com`,
        phone: `98${(10000000 + i).toString().slice(0, 8)}`,
        role: 'CITIZEN',
        points: Math.floor(Math.random() * 500),
        trustScore: 80 + Math.random() * 20
      }
    });
    users.push(user);
  }
  console.log(`✅ Created ${users.length} citizen users\n`);

  // ✅ FIXED: Create authority user with unique phone
  console.log('👮 Creating authority user...');
  await prisma.user.create({
    data: {
      name: 'Authority Admin',
      email: 'weblumeofficial@gmail.com',
      phone: '7208317436',
      role: 'AUTHORITY',
      points: 0,
      trustScore: 100
    }
  });
  console.log('✅ Created authority user\n');

  // Create crews
  console.log('👷 Creating crews...');
  const crews = [];
  const crewNames = [
    'Rajesh Kumar - Team A',
    'Suresh Patil - Team B',
    'Amit Sharma - Team C',
    'Vijay Singh - Team D',
    'Prakash Desai - Team E'
  ];

  for (let i = 0; i < 5; i++) {
    const crew = await prisma.crew.create({
      data: {
        name: crewNames[i],
        phone: `99${(10000000 + i).toString().slice(0, 8)}`,
        email: `crew${i + 1}@aquaguard.com`,
        availability: true,
        expertise: ['PIPE_BURST', 'TAP_LEAK', 'UNDERGROUND'],
        currentLatitude: randomInRange(MUMBAI_BOUNDS.south, MUMBAI_BOUNDS.north),
        currentLongitude: randomInRange(MUMBAI_BOUNDS.west, MUMBAI_BOUNDS.east),
        totalResolved: Math.floor(Math.random() * 50),
        avgResponseTime: 2 + Math.random() * 3,
        rating: 4 + Math.random()
      }
    });
    crews.push(crew);
  }
  console.log(`✅ Created ${crews.length} crews\n`);

  // Create leaks
  console.log('💧 Creating leaks...');
  const severities: Severity[] = ['MINOR', 'MODERATE', 'SEVERE', 'CRITICAL'];
  const flowRates: FlowRate[] = ['DRIP', 'STREAM', 'GUSH', 'FLOOD'];
  const categories: LeakCategory[] = ['PIPE_BURST', 'TAP_LEAK', 'UNDERGROUND', 'VALVE_LEAK'];
  const statuses: Status[] = ['REPORTED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED'];

  const leaks = [];
  for (let i = 0; i < 50; i++) {
    const severity = randomElement(severities);
    const flowRate = randomElement(flowRates);
    const status = randomElement(statuses);
    
    const waterLossRates: { [key: string]: { [key: string]: number } } = {
      DRIP: { MINOR: 10, MODERATE: 25, SEVERE: 50, CRITICAL: 100 },
      STREAM: { MINOR: 100, MODERATE: 250, SEVERE: 500, CRITICAL: 1000 },
      GUSH: { MINOR: 500, MODERATE: 1000, SEVERE: 2000, CRITICAL: 3000 },
      FLOOD: { MINOR: 2000, MODERATE: 5000, SEVERE: 10000, CRITICAL: 20000 }
    };

    const waterLossRate = waterLossRates[flowRate][severity];
    const estimatedCost = waterLossRate * 24 * 30 * 0.05;

    // ✅ Assign some leaks to crews
    const assignedCrewId = (i % 3 === 0) ? randomElement(crews).id : undefined;

    const leak = await prisma.leak.create({
      data: {
        photoUrl: `/uploads/leaks/sample-${(i % 5) + 1}.jpg`,
        photoHash: Math.random().toString(36).substring(7),
        latitude: randomInRange(MUMBAI_BOUNDS.south, MUMBAI_BOUNDS.north),
        longitude: randomInRange(MUMBAI_BOUNDS.west, MUMBAI_BOUNDS.east),
        address: randomElement(ADDRESSES),
        landmark: Math.random() > 0.5 ? 'Near Main Junction' : undefined,
        severity,
        category: randomElement(categories),
        flowRate,
        description: 'Water leaking continuously causing wastage',
        estimatedDuration: Math.floor(Math.random() * 168) + 1,
        waterLossRate,
        estimatedCost,
        status,
        priorityScore: Math.floor(Math.random() * 500),
        reporterId: randomElement(users).id,
        assignedCrewId,
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        resolvedAt: status === 'RESOLVED' ? new Date() : undefined
      }
    });

    leaks.push(leak);

    // Add upvotes
    const upvoteCount = Math.floor(Math.random() * 10);
    for (let j = 0; j < upvoteCount; j++) {
      try {
        await prisma.leakUpvote.create({
          data: {
            leakId: leak.id,
            userId: randomElement(users).id
          }
        });
      } catch (e) {
        // Ignore duplicate upvotes
      }
    }

    // Add status history
    if (status !== 'REPORTED') {
      await prisma.statusHistory.create({
        data: {
          leakId: leak.id,
          oldStatus: 'REPORTED',
          newStatus: status,
          notes: 'Status updated by authority'
        }
      });
    }
  }
  console.log(`✅ Created ${leaks.length} leaks with upvotes\n`);

  // Create clusters
  console.log('🔗 Creating clusters...');
  const clusters = [];
  for (let i = 0; i < 5; i++) {
    const centerLat = randomInRange(MUMBAI_BOUNDS.south, MUMBAI_BOUNDS.north);
    const centerLng = randomInRange(MUMBAI_BOUNDS.west, MUMBAI_BOUNDS.east);

    const cluster = await prisma.cluster.create({
      data: {
        centerLatitude: centerLat,
        centerLongitude: centerLng,
        radius: 100,
        totalReports: 3,
        priorityScore: Math.floor(Math.random() * 300),
        status: randomElement(['REPORTED', 'VERIFIED', 'IN_PROGRESS'] as Status[])
      }
    });

    clusters.push(cluster);

    const nearbyLeaks = leaks.slice(i * 3, i * 3 + 3);
    await prisma.leak.updateMany({
      where: {
        id: {
          in: nearbyLeaks.map(l => l.id)
        }
      },
      data: {
        clusterId: cluster.id
      }
    });
  }
  console.log(`✅ Created ${clusters.length} clusters\n`);

  // Update user points
  console.log('🏆 Calculating user points...');
  for (const user of users) {
    const userLeaks = await prisma.leak.count({
      where: { reporterId: user.id }
    });

    const upvotesReceived = await prisma.leakUpvote.count({
      where: {
        leak: { reporterId: user.id }
      }
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        points: userLeaks * 10 + upvotesReceived * 5
      }
    });
  }
  console.log('✅ Points calculated\n');

  console.log('🎉 Seed completed successfully!\n');
  console.log('📊 Summary:');
  console.log(`   👥 Users: ${users.length + 1} (including 1 authority)`);
  console.log(`   👷 Crews: ${crews.length}`);
  console.log(`   💧 Leaks: ${leaks.length}`);
  console.log(`   🔗 Clusters: ${clusters.length}`);
  console.log('\n🔑 Login Credentials:');
  console.log('   Citizen: kumbharprashant@gmail.com');
  console.log('   Authority: weblumeofficial@gmail.com');
  console.log('   (Use OTP login - check your email)\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });