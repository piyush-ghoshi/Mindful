package com.mindful.wellness.service;

import com.mindful.wellness.entity.Appointment;
import com.mindful.wellness.repository.AppointmentRepository;
import com.mindful.wellness.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Scheduler and dispatcher for role-specific appointment notifications.
 *
 * Ensures students and counsellors receive distinct, role-appropriate notifications
 * tailored to what they need to see or do.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AppointmentReminderScheduler {

    private final AppointmentRepository appointmentRepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("MMM dd, yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm 'UTC'");

    /**
     * Runs every 5 minutes to send 24-hour reminders for upcoming appointments.
     */
    @Scheduled(fixedDelay = 300000)
    @Transactional
    public void sendAppointmentReminders() {
        try {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime reminderTime = now.plusHours(24);
            LocalDateTime reminderTimeEnd = reminderTime.plusMinutes(5);

            List<Appointment> upcomingAppointments = appointmentRepository
                    .findAppointmentsForReminder(now, reminderTime, reminderTimeEnd);

            for (Appointment appointment : upcomingAppointments) {
                sendReminderForAppointment(appointment);
            }
        } catch (Exception e) {
            log.error("Error in appointment reminder scheduler", e);
        }
    }

    @Transactional
    private void sendReminderForAppointment(Appointment appointment) {
        try {
            var student = userRepository.findById(appointment.getStudentId()).orElse(null);
            var counsellor = userRepository.findById(appointment.getCounsellorId()).orElse(null);

            if (student == null || counsellor == null) {
                log.warn("Student or counsellor not found for appointment {}", appointment.getId());
                return;
            }

            String dateStr = appointment.getScheduledStartTime().format(DATE_FMT);
            String timeStr = appointment.getScheduledStartTime().format(TIME_FMT);
            String sessionType = formatType(appointment.getAppointmentType());

            // Student reminder
            String studentMessage = String.format(
                    "Reminder: Your %s session with Dr. %s %s is coming up on %s (%s).",
                    sessionType, counsellor.getFirstName(), counsellor.getLastName(), dateStr, timeStr);
            notificationService.createNotification(
                    appointment.getStudentId(),
                    "APPOINTMENT_REMINDER",
                    "Upcoming Wellness Session",
                    studentMessage,
                    "IN_APP",
                    appointment.getId(),
                    "APPOINTMENT",
                    null
            );

            // Counsellor reminder
            String counsellorMessage = String.format(
                    "Reminder: Upcoming %s consultation with student %s %s on %s (%s).",
                    sessionType, student.getFirstName(), student.getLastName(), dateStr, timeStr);
            notificationService.createNotification(
                    appointment.getCounsellorId(),
                    "APPOINTMENT_REMINDER",
                    "Upcoming Student Consultation",
                    counsellorMessage,
                    "IN_APP",
                    appointment.getId(),
                    "APPOINTMENT",
                    null
            );
        } catch (Exception e) {
            log.error("Error sending reminder for appointment {}", appointment.getId(), e);
        }
    }

    /**
     * Send initial booking request notifications (status = SCHEDULED / pending confirmation).
     */
    @Transactional
    public void sendBookingRequested(Appointment appointment) {
        try {
            var student = userRepository.findById(appointment.getStudentId()).orElse(null);
            var counsellor = userRepository.findById(appointment.getCounsellorId()).orElse(null);

            if (student == null || counsellor == null) {
                log.warn("Student or counsellor not found for appointment {}", appointment.getId());
                return;
            }

            String dateStr = appointment.getScheduledStartTime().format(DATE_FMT);
            String timeStr = appointment.getScheduledStartTime().format(TIME_FMT);
            String sessionType = formatType(appointment.getAppointmentType());

            // Student: booking submitted, awaiting counsellor acceptance
            String studentMessage = String.format(
                    "Your %s session request with Dr. %s %s for %s (%s) has been submitted and is awaiting confirmation.",
                    sessionType, counsellor.getFirstName(), counsellor.getLastName(), dateStr, timeStr);
            notificationService.createNotification(
                    appointment.getStudentId(),
                    "APPOINTMENT_REQUEST",
                    "Session Request Sent",
                    studentMessage,
                    "IN_APP",
                    appointment.getId(),
                    "APPOINTMENT",
                    null
            );

            // Counsellor: actionable request from student
            String counsellorMessage = String.format(
                    "%s %s requested a %s session on %s (%s). Review and confirm in Appointments.",
                    student.getFirstName(), student.getLastName(), sessionType, dateStr, timeStr);
            notificationService.createNotification(
                    appointment.getCounsellorId(),
                    "APPOINTMENT_REQUEST",
                    "New Student Session Request",
                    counsellorMessage,
                    "IN_APP",
                    appointment.getId(),
                    "APPOINTMENT",
                    null
            );
        } catch (Exception e) {
            log.error("Error sending booking request notifications for {}", appointment.getId(), e);
        }
    }

    /**
     * Send confirmation notification to the student when the counsellor confirms the session.
     */
    @Transactional
    public void sendAppointmentConfirmation(Appointment appointment) {
        try {
            var student = userRepository.findById(appointment.getStudentId()).orElse(null);
            var counsellor = userRepository.findById(appointment.getCounsellorId()).orElse(null);

            if (student == null || counsellor == null) {
                log.warn("Student or counsellor not found for appointment {}", appointment.getId());
                return;
            }

            String dateStr = appointment.getScheduledStartTime().format(DATE_FMT);
            String timeStr = appointment.getScheduledStartTime().format(TIME_FMT);
            String sessionType = formatType(appointment.getAppointmentType());

            // Notify the student that the counsellor confirmed their session
            String studentMessage = String.format(
                    "Dr. %s %s confirmed your %s session for %s (%s).",
                    counsellor.getFirstName(), counsellor.getLastName(), sessionType, dateStr, timeStr);
            notificationService.createNotification(
                    appointment.getStudentId(),
                    "APPOINTMENT_CONFIRMATION",
                    "Session Confirmed by Counsellor",
                    studentMessage,
                    "IN_APP",
                    appointment.getId(),
                    "APPOINTMENT",
                    null
            );

            log.info("Sent counsellor confirmation notification to student for appointment {}", appointment.getId());
        } catch (Exception e) {
            log.error("Error sending confirmation for appointment {}", appointment.getId(), e);
        }
    }

    /**
     * Send cancellation notification primarily to the other participant with clear attribution.
     */
    @Transactional
    public void sendAppointmentCancellation(Appointment appointment) {
        try {
            var student = userRepository.findById(appointment.getStudentId()).orElse(null);
            var counsellor = userRepository.findById(appointment.getCounsellorId()).orElse(null);

            if (student == null || counsellor == null) {
                log.warn("Student or counsellor not found for appointment {}", appointment.getId());
                return;
            }

            String dateStr = appointment.getScheduledStartTime().format(DATE_FMT);
            String timeStr = appointment.getScheduledStartTime().format(TIME_FMT);
            String reasonSuffix = (appointment.getCancellationReason() != null && !appointment.getCancellationReason().isBlank())
                    ? " Reason: " + appointment.getCancellationReason()
                    : "";

            boolean cancelledByStudent = appointment.getCancelledBy() != null
                    && appointment.getCancelledBy().equals(appointment.getStudentId());
            boolean cancelledByCounsellor = appointment.getCancelledBy() != null
                    && appointment.getCancelledBy().equals(appointment.getCounsellorId());

            if (cancelledByStudent) {
                // Counsellor needs to know student cancelled
                String counsellorMsg = String.format(
                        "Student %s %s cancelled the session scheduled for %s (%s).%s",
                        student.getFirstName(), student.getLastName(), dateStr, timeStr, reasonSuffix);
                notificationService.createNotification(
                        appointment.getCounsellorId(),
                        "APPOINTMENT_CANCELLATION",
                        "Session Cancelled by Student",
                        counsellorMsg,
                        "IN_APP",
                        appointment.getId(),
                        "APPOINTMENT",
                        null
                );
            } else if (cancelledByCounsellor) {
                // Student needs to know counsellor declined/cancelled
                String studentMsg = String.format(
                        "Dr. %s %s is unavailable for your session on %s (%s).%s",
                        counsellor.getFirstName(), counsellor.getLastName(), dateStr, timeStr, reasonSuffix);
                notificationService.createNotification(
                        appointment.getStudentId(),
                        "APPOINTMENT_CANCELLATION",
                        "Session Declined / Cancelled",
                        studentMsg,
                        "IN_APP",
                        appointment.getId(),
                        "APPOINTMENT",
                        null
                );
            } else {
                // Admin or system cancellation — notify both with role-appropriate wording
                notificationService.createNotification(
                        appointment.getStudentId(),
                        "APPOINTMENT_CANCELLATION",
                        "Session Cancelled",
                        String.format("Your session with Dr. %s %s on %s (%s) was cancelled.%s",
                                counsellor.getFirstName(), counsellor.getLastName(), dateStr, timeStr, reasonSuffix),
                        "IN_APP",
                        appointment.getId(),
                        "APPOINTMENT",
                        null
                );
                notificationService.createNotification(
                        appointment.getCounsellorId(),
                        "APPOINTMENT_CANCELLATION",
                        "Consultation Cancelled",
                        String.format("Consultation with student %s %s on %s (%s) was cancelled.%s",
                                student.getFirstName(), student.getLastName(), dateStr, timeStr, reasonSuffix),
                        "IN_APP",
                        appointment.getId(),
                        "APPOINTMENT",
                        null
                );
            }

            log.info("Sent appointment cancellation notification for appointment {}", appointment.getId());
        } catch (Exception e) {
            log.error("Error sending cancellation for appointment {}", appointment.getId(), e);
        }
    }

    private String formatType(String appointmentType) {
        if (appointmentType == null) return "wellness";
        return switch (appointmentType.toUpperCase()) {
            case "VIDEO" -> "video";
            case "PHONE" -> "phone";
            case "IN_PERSON" -> "in-person";
            default -> "wellness";
        };
    }
}
