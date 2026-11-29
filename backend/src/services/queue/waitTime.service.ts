import { Doctor } from '../../types';

export class WaitTimeService {
  /**
   * Deterministically calculates the estimated waiting time:
   * Estimated Wait = Patients Ahead * Average Consultation Duration
   * 
   * Special cases:
   * - If position is 0 (or already called/in consultation), return 0 minutes.
   * - Never returns negative waiting times.
   * - If doctor is unavailable, return minimum or calculated queue duration with availability flag.
   */
  public static calculateWaitTime(
    patientsAhead: number,
    doctor?: Doctor,
    fallbackMinutesPerPatient: number = 5
  ): number {
    if (patientsAhead <= 0) {
      return 0;
    }

    const durationPerPatient = doctor && doctor.averageConsultationMinutes > 0
      ? doctor.averageConsultationMinutes
      : fallbackMinutesPerPatient;

    return Math.max(2, patientsAhead * durationPerPatient);
  }

  /**
   * Explains wait time calculation for clinical transparency.
   */
  public static getWaitTimeBreakdown(patientsAhead: number, doctor?: Doctor) {
    const minutes = this.calculateWaitTime(patientsAhead, doctor);
    const avg = doctor ? doctor.averageConsultationMinutes : 5;
    return {
      patientsAhead,
      averageMinutesPerPatient: avg,
      estimatedTotalMinutes: minutes,
      isExactGuarantee: false,
      disclaimer: 'Estimated time only, subject to clinical emergencies and consultation pace'
    };
  }
}
