import { Request, Response } from 'express';
import { LeakService } from '../services/leak.service';
import { Severity, FlowRate, LeakCategory } from '@prisma/client';
import { prisma } from '..';

export class LeakController {
  static async createLeak(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Photo is required' });
    }

    const {
      latitude,
      longitude,
      address,
      landmark,
      severity,
      category,
      flowRate,
      description,
      estimatedDuration
    } = req.body;

    if (!latitude || !longitude || !address || !severity || !category || !flowRate) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log('📸 File uploaded:', {
      filename: req.file.filename,
      path: req.file.path,
      size: req.file.size
    });

    const leak = await LeakService.createLeak({
      photoPath: req.file.path,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      address,
      landmark,
      severity: severity as Severity,
      category: category as LeakCategory,
      flowRate: flowRate as FlowRate,
      description,
      estimatedDuration: estimatedDuration ? parseInt(estimatedDuration) : undefined,
      reporterId: req.user.userId
    });

    console.log('✅ Leak created successfully:', leak.id); // ✅ DEBUG

    res.status(201).json({
      success: true,
      leak,
      message: 'Leak reported successfully! +10 points'
    });

  } catch (error: any) {
    console.error('❌ Create leak error:', error); // ✅ DEBUG
    res.status(500).json({ error: error.message || 'Failed to create leak' });
  }
}

  static async getLeaks(req: Request, res: Response) {
    try {
      const { status, severity, bounds, limit } = req.query;

      const filters: any = {};
      if (status) filters.status = status;
      if (severity) filters.severity = severity;
      const limitStr = limit as string;
      if (limitStr) filters.limit = parseInt(limitStr);
      
      const boundsStr = bounds as string;
      if (boundsStr) {
        const [north, south, east, west] = boundsStr.split(',').map(parseFloat);
        filters.bounds = { north, south, east, west };
      }

      const leaks = await LeakService.getLeaks(filters);

      res.json({ leaks });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getMyLeaks(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const leaks = await LeakService.getLeaks({
        userId: req.user.userId
      });

      res.json({ leaks });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getLeakById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const leak = await LeakService.getLeakById(id as string);

      if (!leak) {
        return res.status(404).json({ error: 'Leak not found' });
      }

      res.json({ leak });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async upvoteLeak(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      await LeakService.upvoteLeak(id as string, req.user.userId);

      res.json({ 
        success: true, 
        message: 'Upvoted! +5 points' 
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async addComment(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment cannot be empty' });
    }

    if (content.length > 200) {
      return res.status(400).json({ error: 'Comment too long (max 200 characters)' });
    }

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        leakId: id as string,
        userId: req.user.userId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    res.status(201).json({ comment });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
  }

  static async removeUpvote(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
  
      await prisma.leakUpvote.deleteMany({
        where: {
          leakId: id as string,
          userId: req.user.userId
        }
      });

      // Remove points
      await prisma.user.update({
        where: { id: req.user.userId },
        data: { points: { decrement: 5 } }
      });

      res.json({ success: true, message: 'Upvote removed' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async updateStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (req.user.role !== 'AUTHORITY' && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['REPORTED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const leak = await prisma.leak.findUnique({ where: { id: id as string } });
    if (!leak) {
      return res.status(404).json({ error: 'Leak not found' });
    }

    // ✅ Get user name
    const user = await prisma.user.findUnique({ 
      where: { id: req.user.userId },
      select: { name: true }
    });

    const updatedLeak = await prisma.leak.update({
      where: { id: id as string },
      data: {
        status,
        resolvedAt: status === 'RESOLVED' ? new Date() : null
      }
    });

    // ✅ Add to status history with user name
    await prisma.statusHistory.create({
      data: {
        leakId: id as string,
        oldStatus: leak.status,
        newStatus: status,
        notes: `Status updated by ${user?.name || 'Authority'}`
      }
    });

    res.json({ success: true, leak: updatedLeak });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
}