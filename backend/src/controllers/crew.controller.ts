import { Request, Response } from 'express';
import { CrewService } from '../services/crew.service';

export class CrewController {
  static async getAvailableCrews(req: Request, res: Response) {
    try {
      const crews = await CrewService.getAvailableCrews();
      res.json({ crews });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async assignCrew(req: Request, res: Response) {
    try {
      const { leakId, crewId } = req.body;

      if (!leakId || !crewId) {
        return res.status(400).json({ error: 'Missing leakId or crewId' });
      }

      const leak = await CrewService.assignCrewToLeak(leakId, crewId);

      res.json({ 
        success: true, 
        message: 'Crew assigned successfully',
        leak 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async createCrew(req: Request, res: Response) {
    try {
      const { name, phone, email, expertise } = req.body;

      const crew = await CrewService.createCrew({
        name,
        phone,
        email,
        expertise: expertise || []
      });

      res.status(201).json({ crew });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
}