import { Router } from 'express';
import { CrewController } from '../controllers/crew.controller';
import { authenticate, authorizeRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.use(authorizeRole('AUTHORITY', 'ADMIN'));

router.get('/available', CrewController.getAvailableCrews);
router.post('/assign', CrewController.assignCrew);
router.post('/create', CrewController.createCrew);

export default router;