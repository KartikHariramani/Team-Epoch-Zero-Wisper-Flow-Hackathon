import { Router, Request, Response, NextFunction } from 'express';
import { QueueService } from '../services/queue/queueService';
import { db } from '../database/db';
import { ApiError } from '../utils/ApiError';

export const queueRouter = Router();

// POST /api/queue/register - Register patient and generate token
queueRouter.post('/register', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { patientName, fullName, language = 'hi', departmentId, phoneNumber } = req.body;
    const nameToUse = patientName || fullName;

    if (!nameToUse) {
      throw ApiError.badRequest('Patient name is required.', 'MISSING_PATIENT_NAME');
    }

    const token = QueueService.registerPatient(nameToUse, language, departmentId, phoneNumber);
    const status = QueueService.getQueueStatus(token.tokenNumber);

    res.status(201).json({
      success: true,
      message: 'Patient registered successfully in queue',
      data: {
        token,
        status,
        patientId: token.patientId,
        tokenNumber: token.tokenNumber,
        position: status.position,
        estimatedMinutes: status.estimatedMinutes
      },
      // Direct access fields for existing frontend compatibility
      token,
      status
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/queue/status/:tokenNumber? - Get real-time queue position and wait time
queueRouter.get('/status/:tokenNumber?', (req: Request, res: Response, next: NextFunction) => {
  try {
    const tokenNumber = req.params.tokenNumber;
    const status = QueueService.getQueueStatus(tokenNumber);

    res.json({
      success: true,
      data: status,
      // Spread direct fields for Jayesh's frontend compatibility
      ...status
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/queue/list - List all OPD queue tokens and active doctors
queueRouter.get('/list', (req: Request, res: Response, next: NextFunction) => {
  try {
    const tokens = db.getTokens();
    const doctors = db.getDoctors();
    const waitingTokens = tokens.filter(t => t.status === 'WAITING');
    const calledToken = tokens.find(t => t.status === 'CALLED') || null;

    res.json({
      success: true,
      tokens,
      doctors,
      waitingCount: waitingTokens.length,
      calledToken
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/queue/cancel - Cancel a token
queueRouter.post('/cancel', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tokenNumber } = req.body;
    if (!tokenNumber) {
      throw ApiError.badRequest('Token number is required to cancel.', 'MISSING_TOKEN_NUMBER');
    }
    const cancelled = QueueService.cancelToken(tokenNumber);
    res.json({
      success: true,
      message: `Token ${tokenNumber} cancelled successfully.`,
      data: cancelled
    });
  } catch (err) {
    next(err);
  }
});
