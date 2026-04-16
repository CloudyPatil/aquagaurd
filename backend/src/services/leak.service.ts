import { PrismaClient, Leak, Severity, FlowRate, LeakCategory } from '@prisma/client';
import { ExifService } from './exif.service';
import { HashService } from './hash.service';
import { WaterLossCalculator } from '../utils/waterLoss.calculator';
import { ClusterService } from './cluster.service';
import path from 'path'; // ✅ ADD THIS LINE

const prisma = new PrismaClient();

interface CreateLeakData {
  photoPath: string;
  latitude: number;
  longitude: number;
  address: string;
  landmark?: string;
  severity: Severity;
  category: LeakCategory;
  flowRate: FlowRate;
  description?: string;
  estimatedDuration?: number;
  reporterId: string;
}

export class LeakService {
  static async createLeak(data: CreateLeakData): Promise<Leak> {
    // Extract EXIF data
    const exifData = await ExifService.extractExif(data.photoPath);
    console.log('📸 EXIF Data:', exifData);

    // Validate GPS match if EXIF has GPS
    if (exifData.gps) {
      const gpsValidation = await ExifService.validateGPSMatch(
        exifData.gps,
        { latitude: data.latitude, longitude: data.longitude }
      );

      console.log('📍 GPS Validation:', gpsValidation);

      if (!gpsValidation.isMatch) {
        exifData.warnings.push(`GPS mismatch: ${gpsValidation.distance}m away`);
        exifData.validationScore -= 20;
      }
    }

    // Generate image hash
    const imageHash = await HashService.generateImageHash(data.photoPath);

    // Check for duplicates
    const recentLeaks = await prisma.leak.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
      },
      select: { photoHash: true }
    });

    const duplicateCheck = await HashService.isDuplicate(
      imageHash,
      recentLeaks.map(l => l.photoHash).filter(Boolean) as string[]
    );

    console.log('🔍 Duplicate Check:', duplicateCheck);

    // Calculate water loss
    const waterLoss = WaterLossCalculator.calculate(
      data.severity,
      data.flowRate,
      data.estimatedDuration || 24
    );

    console.log('💧 Water Loss:', waterLoss);

    // ✅ FIXED: Create leak with correct path handling
    const leak = await prisma.leak.create({
      data: {
        photoUrl: `/uploads/leaks/${path.basename(data.photoPath)}`, // ✅ NOW path IS DEFINED
        photoHash: imageHash,
        exifData: exifData as any,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        landmark: data.landmark,
        severity: data.severity,
        category: data.category,
        flowRate: data.flowRate,
        description: data.description,
        estimatedDuration: data.estimatedDuration,
        waterLossRate: waterLoss.litersPerHour,
        estimatedCost: waterLoss.costPerMonth,
        status: 'REPORTED',
        isFlagged: exifData.validationScore < 40 || duplicateCheck.isDuplicate,
        flagReason: exifData.validationScore < 40 
          ? `Low validation score: ${exifData.validationScore}%` 
          : duplicateCheck.isDuplicate 
          ? `Possible duplicate (${duplicateCheck.similarity}% similar)` 
          : undefined,
        reporterId: data.reporterId
      }
    });

    // Update user points (if not flagged)
    if (!leak.isFlagged) {
      await prisma.user.update({
        where: { id: data.reporterId },
        data: {
          points: { increment: 10 }
        }
      });
    }

    // Process clustering
    const cluster = await ClusterService.processCluster(leak);
    if (cluster) {
      console.log('🔗 Leak added to cluster:', cluster.id);
    }

    // Calculate priority score
    await this.updateLeakPriority(leak.id);

    return leak;
  }

  // ... rest of the methods stay the same
  static async updateLeakPriority(leakId: string): Promise<void> {
  try {
    const leak = await prisma.leak.findUnique({
      where: { id: leakId },
      include: {
        upvotes: true,
        cluster: {
          include: {
            leaks: true
          }
        }
      }
    });

    if (!leak) return;

    let score = 0;

    // Base severity score
    const severityScores = { MINOR: 10, MODERATE: 25, SEVERE: 50, CRITICAL: 100 };
    score += severityScores[leak.severity];

    // Upvotes
    score += leak.upvotes.length * 5;

    // Water loss rate
    score += (leak.waterLossRate || 0) / 10;

    // Time factor
    const hoursOld = (Date.now() - leak.createdAt.getTime()) / (1000 * 60 * 60);
    score += hoursOld * 0.5;

    // Cluster bonus
    if (leak.cluster) {
      score += leak.cluster.leaks.length * 5;
    }

    await prisma.leak.update({
      where: { id: leakId },
      data: { priorityScore: Math.round(score) }
    });
  } catch (error) {
    console.error('Error updating leak priority:', error);
    // Don't throw - just log the error
  }
}

  static async getLeaks(filters: {
  status?: string;
  severity?: Severity;
  userId?: string;
  bounds?: { north: number; south: number; east: number; west: number };
  limit?: number;
}) {
  const where: any = {};

  // ✅ FIX: Handle multiple statuses
  if (filters.status) {
    const statuses = filters.status.split(',');
    if (statuses.length > 1) {
      where.status = { in: statuses };
    } else {
      where.status = filters.status;
    }
  }
  
  if (filters.severity) where.severity = filters.severity;
  if (filters.userId) where.reporterId = filters.userId;
  
  if (filters.bounds) {
    where.latitude = {
      gte: filters.bounds.south,
      lte: filters.bounds.north
    };
    where.longitude = {
      gte: filters.bounds.west,
      lte: filters.bounds.east
    };
  }

  return await prisma.leak.findMany({
    where,
    include: {
      reporter: {
        select: {
          id: true,
          name: true,
          points: true
        }
      },
      cluster: true,
      upvotes: true,
      _count: {
        select: {
          upvotes: true,
          comments: true
        }
      }
    },
    orderBy: { priorityScore: 'desc' },
    take: filters.limit || 50
  });
}

  static async upvoteLeak(leakId: string, userId: string) {
    const existing = await prisma.leakUpvote.findUnique({
      where: {
        leakId_userId: { leakId, userId }
      }
    });

    if (existing) {
      throw new Error('Already upvoted');
    }

    await prisma.leakUpvote.create({
      data: { leakId, userId }
    });

    await this.updateLeakPriority(leakId);

    await prisma.user.update({
      where: { id: userId },
      data: { points: { increment: 5 } }
    });

    return { success: true };
  }

  static async getLeakById(leakId: string) {
  return await prisma.leak.findUnique({
    where: { id: leakId },
    include: {
      reporter: {
        select: {
          id: true,
          name: true, // ✅ Include name
          points: true,
          trustScore: true
        }
      },
      cluster: {
        include: {
          leaks: {
            include: {
              reporter: {
                select: {
                  id: true,
                  name: true // ✅ Include name in cluster leaks
                }
              }
            }
          }
        }
      },
      upvotes: {
        include: {
          user: {
            select: {
              id: true,
              name: true // ✅ Include name in upvotes
            }
          }
        }
      },
      comments: {
        include: {
          user: {
            select: {
              id: true,
              name: true // ✅ Include name in comments
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      statusHistory: {
        orderBy: { createdAt: 'desc' }
      }
    }
  });
}
}