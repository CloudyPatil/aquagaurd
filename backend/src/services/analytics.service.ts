import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class AnalyticsService {
  static async getOverallStats() {
    const [
      totalLeaks,
      resolvedLeaks,
      activeLeaks,
      totalWaterSaved,
      totalUsers,
      totalUpvotes
    ] = await Promise.all([
      prisma.leak.count(),
      prisma.leak.count({ where: { status: 'RESOLVED' } }),
      prisma.leak.count({ where: { status: { in: ['REPORTED', 'VERIFIED', 'IN_PROGRESS'] } } }),
      prisma.leak.aggregate({
        where: { status: 'RESOLVED' },
        _sum: { waterLossRate: true }
      }),
      prisma.user.count({ where: { role: 'CITIZEN' } }),
      prisma.leakUpvote.count()
    ]);

    const waterSavedLiters = (totalWaterSaved._sum.waterLossRate || 0) * 24 * 7;
    const waterSavedCost = waterSavedLiters * 0.05;

    return {
      totalLeaks,
      resolvedLeaks,
      activeLeaks,
      resolutionRate: totalLeaks > 0 ? Math.round((resolvedLeaks / totalLeaks) * 100) : 0,
      waterSavedLiters: Math.round(waterSavedLiters),
      waterSavedCost: Math.round(waterSavedCost),
      totalUsers,
      totalUpvotes,
      avgResponseTime: 2.5
    };
  }

  static async getUserStats(userId: string) {
    const [user, leaksReported, upvotesGiven, upvotesReceived] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          leaksReported: {
            where: { status: 'RESOLVED' },
            select: { waterLossRate: true }
          }
        }
      }),
      prisma.leak.count({ where: { reporterId: userId } }),
      prisma.leakUpvote.count({ where: { userId } }),
      prisma.leakUpvote.count({
        where: {
          leak: { reporterId: userId }
        }
      })
    ]);

    if (!user) throw new Error('User not found');

    const personalWaterSaved = user.leaksReported.reduce(
      (sum, leak) => sum + (leak.waterLossRate || 0) * 24 * 7,
      0
    );

    let badge = 'Newcomer';
    if (leaksReported >= 50) badge = 'AquaGuard Elite 💎';
    else if (leaksReported >= 20) badge = 'Civic Champion 🏅';
    else if (leaksReported >= 5) badge = 'Water Warrior 🌊';

    return {
      user: {
        id: user.id,
        name: user.name,
        points: user.points,
        trustScore: user.trustScore,
        badge
      },
      stats: {
        leaksReported,
        upvotesGiven,
        upvotesReceived,
        waterSaved: Math.round(personalWaterSaved),
        rank: await this.getUserRank(userId)
      }
    };
  }

  static async getLeaderboard(limit: number = 10) {
    const users = await prisma.user.findMany({
      where: { role: 'CITIZEN' },
      orderBy: { points: 'desc' },
      take: limit,
      select: {
        id: true,
        name: true,
        points: true,
        _count: {
          select: {
            leaksReported: true
          }
        }
      }
    });

    return users.map((user, index) => ({
      rank: index + 1,
      userId: user.id,
      name: user.name,
      points: user.points,
      leaksReported: user._count.leaksReported
    }));
  }

  private static async getUserRank(userId: string): Promise<number> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { points: true }
    });

    if (!user) return 0;

    const rank = await prisma.user.count({
      where: {
        role: 'CITIZEN',
        points: { gt: user.points }
      }
    });

    return rank + 1;
  }

  static async getTimeSeriesData(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const leaks = await prisma.leak.findMany({
      where: {
        createdAt: { gte: startDate }
      },
      select: {
        createdAt: true,
        status: true,
        severity: true
      }
    });

    const dailyStats: { [key: string]: any } = {};

    leaks.forEach(leak => {
      const date = leak.createdAt.toISOString().split('T')[0];
      if (!dailyStats[date]) {
        dailyStats[date] = {
          date,
          reported: 0,
          resolved: 0,
          critical: 0
        };
      }
      dailyStats[date].reported++;
      if (leak.status === 'RESOLVED') dailyStats[date].resolved++;
      if (leak.severity === 'CRITICAL') dailyStats[date].critical++;
    });

    return Object.values(dailyStats).sort((a: any, b: any) => 
      a.date.localeCompare(b.date)
    );
  }

  static async getSeverityDistribution() {
    const distribution = await prisma.leak.groupBy({
      by: ['severity'],
      _count: true,
      where: {
        status: { not: 'REJECTED' }
      }
    });

    return distribution.map(item => ({
      severity: item.severity,
      count: item._count
    }));
  }

  static async getStatusDistribution() {
    const distribution = await prisma.leak.groupBy({
      by: ['status'],
      _count: true
    });

    return distribution.map(item => ({
      status: item.status,
      count: item._count
    }));
  }

  static async getClusterStats() {
    const clusters = await prisma.cluster.findMany({
      include: {
        leaks: true
      }
    });

    return {
      totalClusters: clusters.length,
      activeClusters: clusters.filter(c => c.status !== 'RESOLVED').length,
      avgLeaksPerCluster: clusters.length > 0 
        ? Math.round(clusters.reduce((sum, c) => sum + c.leaks.length, 0) / clusters.length)
        : 0,
      largestCluster: Math.max(...clusters.map(c => c.leaks.length), 0)
    };
  }
}