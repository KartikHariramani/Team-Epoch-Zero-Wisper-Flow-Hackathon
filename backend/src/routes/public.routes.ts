import { Router } from 'express';
import { config } from '../config';
import { QueueService } from '../services/queue/queueService';

export const publicRouter = Router();

/** Lobby-display data: token numbers only – never names, phones or PINs. */
publicRouter.get('/board', (_req, res) => { res.json({ success: true, ...QueueService.board() }); });

publicRouter.get('/info', (_req, res) => {
  res.json({
    success: true, hospitalName: config.hospitalName, registrationMode: config.registrationMode,
    departments: QueueService.departmentsPublic()
  });
});
