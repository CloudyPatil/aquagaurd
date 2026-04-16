import { PrismaClient, Leak, Cluster } from '@prisma/client';
import { ExifService } from './exif.service';

const prisma = new PrismaClient();

export class ClusterService {
  private static readonly CLUSTER_RADIUS = 100; // meters
  private static readonly CLUSTER_TIME_WINDOW = 2; // hours

  static async findNearbyLeaks(
    latitude: number,
    longitude: number,
    radiusMeters: number = this.CLUSTER_RADIUS
  ): Promise<Leak[]> {
    const recentLeaks = await prisma.leak.findMany({
      where: {
        status: 'REPORTED',
        createdAt: {
          gte: new Date(Date.now() - this.CLUSTER_TIME_WINDOW * 60 * 60 * 1000)
        }
      }
    });

    const nearbyLeaks = recentLeaks.filter(leak => {
      const distance = ExifService.calculateDistance(
        latitude,
        longitude,
        leak.latitude,
        leak.longitude
      );
      return distance <= radiusMeters;
    });

    return nearbyLeaks;
  }

  static async processCluster(leak: Leak): Promise<Cluster | null> {
  try {
    const nearbyLeaks = await this.findNearbyLeaks(leak.latitude, leak.longitude);

    if (nearbyLeaks.length === 0) {
      console.log('No nearby leaks found for clustering');
      return null;
    }

    const existingCluster = await prisma.cluster.findFirst({
      where: {
        leaks: {
          some: {
            id: {
              in: nearbyLeaks.map(l => l.id)
            }
          }
        }
      },
      include: {
        leaks: true
      }
    });

    if (existingCluster) {
      const updatedCluster = await prisma.cluster.update({
        where: { id: existingCluster.id },
        data: {
          leaks: {
            connect: { id: leak.id }
          },
          totalReports: existingCluster.totalReports + 1,
          centerLatitude: this.calculateCentroidLat([...existingCluster.leaks, leak]),
          centerLongitude: this.calculateCentroidLng([...existingCluster.leaks, leak])
        }
      });

      await this.updateClusterPriority(updatedCluster.id);
      console.log('✅ Leak added to existing cluster:', updatedCluster.id);
      return updatedCluster;
    } else {
      const allLeaksInCluster = [...nearbyLeaks, leak];
      
      const cluster = await prisma.cluster.create({
        data: {
          centerLatitude: this.calculateCentroidLat(allLeaksInCluster),
          centerLongitude: this.calculateCentroidLng(allLeaksInCluster),
          radius: this.CLUSTER_RADIUS,
          totalReports: allLeaksInCluster.length,
          status: 'REPORTED'
        }
      });

      await prisma.leak.updateMany({
        where: {
          id: {
            in: allLeaksInCluster.map(l => l.id)
          }
        },
        data: {
          clusterId: cluster.id
        }
      });

      await this.updateClusterPriority(cluster.id);
      console.log('✅ New cluster created:', cluster.id);
      return cluster;
    }
  } catch (error) {
    console.error('❌ Cluster processing error:', error);
    // Don't throw - clustering is optional
    return null;
  }
}

  private static calculateCentroidLat(leaks: Leak[]): number {
    const sum = leaks.reduce((acc, leak) => acc + leak.latitude, 0);
    return sum / leaks.length;
  }

  private static calculateCentroidLng(leaks: Leak[]): number {
    const sum = leaks.reduce((acc, leak) => acc + leak.longitude, 0);
    return sum / leaks.length;
  }

  static async updateClusterPriority(clusterId: string): Promise<void> {
    const cluster = await prisma.cluster.findUnique({
      where: { id: clusterId },
      include: {
        leaks: true
      }
    });

    if (!cluster) return;

    const priorityScore = this.calculatePriorityScore(cluster.leaks, cluster.totalReports);

    await prisma.cluster.update({
      where: { id: clusterId },
      data: { priorityScore }
    });
  }

  private static calculatePriorityScore(leaks: Leak[], totalReports: number): number {
    let score = 0;

    score += totalReports * 10;

    const severityScores = { MINOR: 5, MODERATE: 10, SEVERE: 20, CRITICAL: 40 };
    leaks.forEach(leak => {
      score += severityScores[leak.severity];
    });

    const totalWaterLoss = leaks.reduce((sum, leak) => sum + (leak.waterLossRate || 0), 0);
    score += totalWaterLoss / 100;

    const oldestLeak = leaks.reduce((oldest, leak) => 
      leak.createdAt < oldest.createdAt ? leak : oldest
    );
    const hoursOld = (Date.now() - oldestLeak.createdAt.getTime()) / (1000 * 60 * 60);
    score += hoursOld * 0.5;

    return Math.round(Math.min(score, 1000));
  }
}