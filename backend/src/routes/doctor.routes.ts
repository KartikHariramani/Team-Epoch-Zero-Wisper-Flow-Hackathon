import { Router, Request, Response, NextFunction } from 'express';
import { QueueService } from '../services/queue/queueService';
import { db } from '../database/db';
import { ApiError } from '../utils/ApiError';

export const doctorRouter = Router();

// POST /api/doctor/call-next - Doctor calls the next patient in queue
doctorRouter.post('/call-next', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { doctorId } = req.body || {};
    const result = QueueService.callNextPatient(doctorId);

    res.json({
      success: true,
      data: result,
      // Compatibility fields for Jayesh's frontend
      calledToken: result.calledToken,
      remainingWaiting: result.remainingWaiting
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/doctor/complete - Doctor completes a consultation
doctorRouter.post('/complete', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tokenNumber, doctorId } = req.body || {};
    if (!tokenNumber) {
      throw ApiError.badRequest('Token number is required to complete consultation.', 'MISSING_TOKEN_NUMBER');
    }

    const completed = QueueService.completeConsultation(tokenNumber, doctorId);
    res.json({
      success: true,
      message: `Consultation for token ${tokenNumber} completed.`,
      data: completed
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/doctor/toggle-availability - Doctor toggles on-duty/break status
doctorRouter.post('/toggle-availability', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { doctorId, isAvailable } = req.body || {};
    const doctors = db.getDoctors();
    const docId = doctorId || (doctors.length > 0 ? doctors[0].id : null);

    if (!docId) {
      throw ApiError.notFound('No doctor found in hospital.', 'DOCTOR_NOT_FOUND');
    }

    const updated = db.toggleDoctorAvailability(docId, Boolean(isAvailable));
    res.json({
      success: true,
      message: `Doctor availability set to ${isAvailable}`,
      data: updated,
      // Direct access for compatibility
      doctor: updated
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/doctor/list - Get all hospital doctors
doctorRouter.get('/list', (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctors = db.getDoctors();
    res.json({
      success: true,
      data: doctors,
      doctors
    });
  } catch (err) {
    next(err);
  }
});
