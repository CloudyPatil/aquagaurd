import { Request, Response } from 'express';
import { AnalyticsService } from '../services/analytics.service';

export class AnalyticsController {
  static async getOverview(req: Request, res: Response) {
    try {
      const stats = await AnalyticsService.getOverallStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getUserStats(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const stats = await AnalyticsService.getUserStats(req.user.userId);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getLeaderboard(req: Request, res: Response) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const leaderboard = await AnalyticsService.getLeaderboard(limit);
      res.json({ leaderboard });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getTimeSeries(req: Request, res: Response) {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      const data = await AnalyticsService.getTimeSeriesData(days);
      res.json({ data });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getDistribution(req: Request, res: Response) {
    try {
      const [severity, status] = await Promise.all([
        AnalyticsService.getSeverityDistribution(),
        AnalyticsService.getStatusDistribution()
      ]);

      res.json({ severity, status });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getClusterStats(req: Request, res: Response) {
    try {
      const stats = await AnalyticsService.getClusterStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}