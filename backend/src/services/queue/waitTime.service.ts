import { db, todayString } from '../../database/db';
import { Doctor } from '../../types';

export class WaitTimeService {
  /**
   * Average consultation length for a doctor. Starts from the configured baseline and blends in
   * what actually happened today (last 10 completed consultations) once there are at least 3 samples,
   * so estimates self-correct for slow or fast clinics.
   */
  public static averageMinutes(doctor: Doctor): number {
    const base = doctor.averageConsultationMinutes > 0 ? doctor.averageConsultationMinutes : 5;
    const today = todayString();
    const durations = db.getState().tokens
      .filter((t) => t.doctorId === doctor.id && t.queueDate === today && t.status === 'COMPLETED' && t.completedAt && (t.startedAt || t.calledAt))
      .sort((a, b) => (a.completedAt! < b.completedAt! ? -1 : 1))
      .slice(-10)
      .map((t) => (Date.parse(t.completedAt!) - Date.parse((t.startedAt || t.calledAt)!)) / 60000)
      .filter((m) => m > 0.2 && m < 120);
    if (durations.length < 3) return base;
    const blended = (durations.reduce((a, b) => a + b, 0) + base * 2) / (durations.length + 2);
    return Math.min(60, Math.max(2, Math.round(blended * 10) / 10));
  }

  /** Minutes until a WAITING patient with `ahead` patients in front is likely to be called. */
  public static estimateMinutes(doctor: Doctor | undefined, ahead: number, active?: { status: string; startedAt?: string; calledAt?: string }): number {
    if (!doctor) return 0;
    const avg = this.averageMinutes(doctor);
    let activeRemaining = 0;
    if (active) {
      if (active.status === 'IN_CONSULTATION' && active.startedAt) {
        const elapsed = (Date.now() - Date.parse(active.startedAt)) / 60000;
        activeRemaining = Math.max(0, avg - elapsed);
      } else {
        activeRemaining = avg; // called but not yet started
      }
    }
    return Math.max(0, Math.ceil(ahead * avg + activeRemaining));
  }
}
