import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { parseIntent } from './services/nlp/intentParser';
import { getLocalizedResponse } from './services/nlp/templates';
import { QueueService } from './services/queue/queueService';
import { db } from './database/db';
import { VoiceInteractionRequest, VoiceInteractionResponse } from './types';
import { queueRouter } from './routes/queue.routes';
import { doctorRouter } from './routes/doctor.routes';
import { reminderRouter } from './routes/reminder.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve static frontend in production if dist/public exists
const publicDir = path.resolve(__dirname, '../public');
app.use(express.static(publicDir));

// Healthcheck endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    product: 'MediFlow Voice',
    team: 'Team Epoch Zero',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'production',
    database: {
      type: 'Persistent JSON/SQLite Store',
      activeTokensCount: db.getTokens().filter(t => t.status === 'WAITING').length,
      doctorsCount: db.getDoctors().length
    }
  });
});

// Kamal's Voice Interaction Pipeline Endpoint
app.post('/api/voice/interact', (req: Request, res: Response) => {
  const { text, language = 'hi', tokenNumber } = req.body as VoiceInteractionRequest;

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Valid text input is required.' });
  }

  const intentResult = parseIntent(text, language);
  let responseText = '';
  let responseData: any = {};

  switch (intentResult.intent) {
    case 'REGISTER_PATIENT': {
      const patientName = intentResult.entities.patientName || 'Patient';
      const token = QueueService.registerPatient(patientName, language);
      const queueStatus = QueueService.getQueueStatus(token.tokenNumber);
      responseText = getLocalizedResponse('REGISTER_PATIENT', language, {
        patientName: intentResult.entities.patientName,
        tokenNumber: token.tokenNumber,
        ahead: queueStatus.ahead,
        minutes: queueStatus.estimatedMinutes
      });
      responseData = { token, queueStatus };
      break;
    }

    case 'CHECK_WAIT_TIME':
    case 'CHECK_QUEUE_POSITION':
    case 'CHECK_TOKEN_STATUS': {
      const activeTokenNumber = intentResult.entities.tokenNumber || tokenNumber;
      const status = QueueService.getQueueStatus(activeTokenNumber);
      responseText = getLocalizedResponse(intentResult.intent, language, {
        tokenNumber: status.tokenNumber || 'A-101',
        ahead: status.ahead,
        minutes: status.estimatedMinutes,
        status: status.status
      });
      responseData = { queueStatus: status };
      break;
    }

    case 'CHECK_DOCTOR_STATUS': {
      const doctors = db.getDoctors();
      const doc = doctors[0];
      responseText = getLocalizedResponse('CHECK_DOCTOR_STATUS', language, {
        doctorName: doc ? doc.name : 'Dr. Sharma',
        isAvailable: doc ? doc.isAvailable : true
      });
      responseData = { doctor: doc };
      break;
    }

    case 'REPEAT_INFORMATION':
    case 'HELP':
    default: {
      responseText = getLocalizedResponse(intentResult.intent, language);
      break;
    }
  }

  const response: VoiceInteractionResponse = {
    intent: intentResult.intent,
    responseText,
    audioPrompt: true,
    data: responseData
  };

  return res.json(response);
});

// Mount Modular Routes
app.use('/api/queue', queueRouter);
app.use('/api/doctor', doctorRouter);
app.use('/api/reminders', reminderRouter);

// Centralized error handling
app.use(errorHandler);

// Fallback route to SPA index.html
app.get('*', (req: Request, res: Response) => {
  const indexPath = path.join(publicDir, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <title>MediFlow Voice - Backend Active</title>
          <style>
            body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 2rem; text-align: center; }
            .card { background: #1e293b; max-width: 600px; margin: 3rem auto; padding: 2rem; border-radius: 1rem; border: 1px solid #334155; }
            h1 { color: #38bdf8; }
            .badge { background: #0369a1; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.875rem; }
          </style>
        </head>
        <body>
          <div class="card">
            <span class="badge">Backend Active</span>
            <h1>MediFlow Voice</h1>
            <p>Your Hospital. Your Language. Your Voice.</p>
            <p>API is operational. Build frontend to view interface.</p>
            <p><code>GET /api/health</code>: OK</p>
          </div>
        </body>
        </html>
      `);
    }
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[MediFlow Voice] Server running on http://localhost:${PORT}`);
    console.log(`[MediFlow Voice] Zero external credentials required. Healthcheck at /api/health`);
  });
}

export default app;
