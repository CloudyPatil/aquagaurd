import { Router } from 'express';
import { LeakController } from '../controllers/leak.controller';
import { authenticate } from '../middleware/auth.middleware';
import { upload } from '../config/multer.config';
import { prisma } from '../index';
import { authenticate, authorizeRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', upload.single('photo'), LeakController.createLeak);
router.get('/', LeakController.getLeaks);
router.get('/my', LeakController.getMyLeaks);
router.get('/:id', LeakController.getLeakById);

// ✅ NEW ROUTES
router.post('/:id/upvote', LeakController.upvoteLeak);
router.delete('/:id/upvote', LeakController.removeUpvote);
router.post('/:id/comment', LeakController.addComment);

// Add this line
router.patch('/:id/status', authorizeRole('AUTHORITY', 'ADMIN'), LeakController.updateStatus);

export default router;