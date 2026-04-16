import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class CrewService {
  // Get all available crews
  static async getAvailableCrews() {
    return await prisma.crew.findMany({
      where: { availability: true },
      include: {
        assignedLeaks: {
          where: {
            status: { in: ['VERIFIED', 'IN_PROGRESS'] }
          }
        }
      },
      orderBy: { avgResponseTime: 'asc' }
    });
  }

  // Assign crew to leak
  static async assignCrewToLeak(leakId: string, crewId: string) {
    // Update leak
    const leak = await prisma.leak.update({
      where: { id: leakId },
      data: {
        assignedCrewId: crewId,
        status: 'VERIFIED'
      },
      include: {
        assignedCrew: true,
        reporter: true
      }
    });

    // Add status history
    await prisma.statusHistory.create({
      data: {
        leakId,
        oldStatus: 'REPORTED',
        newStatus: 'VERIFIED',
        notes: `Assigned to crew: ${leak.assignedCrew?.name}`
      }
    });

    return leak;
  }

  // Create crew
  static async createCrew(data: {
    name: string;
    phone: string;
    email?: string;
    expertise: string[];
  }) {
    return await prisma.crew.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email,
        expertise: data.expertise,
        availability: true
      }
    });
  }

  // Get crew by ID
  static async getCrewById(id: string) {
    return await prisma.crew.findUnique({
      where: { id },
      include: {
        assignedLeaks: {
          include: {
            reporter: {
              select: { id: true, name: true }
            }
          }
        }
      }
    });
  }
}