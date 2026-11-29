import { Router, Request, Response, NextFunction } from 'express';
import { ReminderService } from '../services/notification/reminder.service';
import { db } from '../database/db';

export const reminderRouter = Router();

// GET /api/reminders/pending/:tokenNumber? - Get pending reminder events for a token
reminderRouter.get('/pending/:tokenNumber?', (req: Request, res: Response, next: NextFunction) => {
  try {
    const tokenNumber = req.params.tokenNumber;
    const reminders = ReminderService.getPendingReminders(tokenNumber);

    res.json({
      success: true,
      data: reminders,
      reminders
    });
  } catch (err) {
    next(err);
  }
});
