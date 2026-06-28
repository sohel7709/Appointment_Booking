package com.Booking.module.prescription.service;

import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.prescription.entity.Prescription;
import com.Booking.module.prescription.entity.PrescribedMedicine;
import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Service
public class PdfGenerationService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    public byte[] generate(Prescription rx, Clinic clinic) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document doc = new Document(pdf);

            PdfFont bold    = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);

            // ── Header: Clinic branding ─────────────────────────────────────
            doc.add(new Paragraph(clinic.getName() != null ? clinic.getName() : "Clinic")
                    .setFont(bold).setFontSize(18).setTextAlignment(TextAlignment.CENTER));
            if (clinic.getPhone() != null)
                doc.add(new Paragraph("Phone: " + clinic.getPhone())
                        .setFont(regular).setFontSize(10).setTextAlignment(TextAlignment.CENTER));
            if (clinic.getAddress() != null)
                doc.add(new Paragraph(clinic.getAddress())
                        .setFont(regular).setFontSize(10).setTextAlignment(TextAlignment.CENTER));

            doc.add(new Paragraph("_".repeat(90)).setFontColor(ColorConstants.GRAY));

            // ── Prescription header ─────────────────────────────────────────
            doc.add(new Paragraph("PRESCRIPTION")
                    .setFont(bold).setFontSize(14));
            doc.add(new Paragraph("Ref: " + rx.getRxReference()
                    + "    Date: " + (rx.getPrescriptionDate() != null ? rx.getPrescriptionDate().format(DATE_FMT) : ""))
                    .setFont(regular).setFontSize(10));

            doc.add(new Paragraph("_".repeat(90)).setFontColor(ColorConstants.GRAY));

            // ── Patient info ────────────────────────────────────────────────
            String patientLine = "Patient: " + orEmpty(rx.getPatientName())
                    + (rx.getPatientAge() != null ? "    Age: " + rx.getPatientAge() + " yrs" : "")
                    + (rx.getPatientGender() != null ? "    Gender: " + rx.getPatientGender() : "");
            doc.add(new Paragraph(patientLine).setFont(regular).setFontSize(11));
            if (rx.getPatientMobile() != null)
                doc.add(new Paragraph("Mobile: " + rx.getPatientMobile()).setFont(regular).setFontSize(10));

            doc.add(new Paragraph("_".repeat(90)).setFontColor(ColorConstants.GRAY));

            // ── Diagnosis ───────────────────────────────────────────────────
            if (rx.getDiagnosis() != null && !rx.getDiagnosis().isBlank()) {
                doc.add(new Paragraph("Diagnosis:").setFont(bold).setFontSize(11));
                doc.add(new Paragraph(rx.getDiagnosis()).setFont(regular).setFontSize(11));
                doc.add(new Paragraph("_".repeat(90)).setFontColor(ColorConstants.GRAY));
            }

            // ── Medicines table ─────────────────────────────────────────────
            List<PrescribedMedicine> medicines = rx.getMedicines();
            if (medicines != null && !medicines.isEmpty()) {
                doc.add(new Paragraph("Rx").setFont(bold).setFontSize(13));

                Table table = new Table(UnitValue.createPercentArray(new float[]{35, 15, 20, 15, 15}))
                        .setWidth(UnitValue.createPercentValue(100));

                for (String header : new String[]{"Medicine", "Dosage", "Frequency", "Duration", "Instructions"}) {
                    table.addHeaderCell(new Cell().add(new Paragraph(header).setFont(bold).setFontSize(10))
                            .setBackgroundColor(ColorConstants.LIGHT_GRAY)
                            .setBorder(new SolidBorder(0.5f)));
                }

                for (PrescribedMedicine med : medicines) {
                    String nameComp = med.getDrugName()
                            + (med.getComposition() != null ? "\n(" + med.getComposition() + ")" : "");
                    table.addCell(cell(nameComp, regular));
                    table.addCell(cell(orEmpty(med.getDosage()), regular));
                    table.addCell(cell(orEmpty(med.getFrequency()), regular));
                    table.addCell(cell(orEmpty(med.getDuration()), regular));
                    table.addCell(cell(orEmpty(med.getInstructions()), regular));
                }
                doc.add(table);
                doc.add(new Paragraph(" "));
            }

            // ── Advice ──────────────────────────────────────────────────────
            if (rx.getAdvice() != null && !rx.getAdvice().isBlank()) {
                doc.add(new Paragraph("Advice: ").setFont(bold).setFontSize(11)
                        .add(new com.itextpdf.layout.element.Text(rx.getAdvice()).setFont(regular)));
            }

            // ── Follow-up ───────────────────────────────────────────────────
            if (rx.getFollowUpDate() != null) {
                doc.add(new Paragraph("Follow-up: " + rx.getFollowUpDate().format(DATE_FMT))
                        .setFont(regular).setFontSize(11));
            }

            doc.add(new Paragraph("_".repeat(90)).setFontColor(ColorConstants.GRAY));

            // ── Doctor signature block ──────────────────────────────────────
            doc.add(new Paragraph(orEmpty(rx.getDoctorName())).setFont(bold).setFontSize(12));
            if (rx.getDoctorQualification() != null)
                doc.add(new Paragraph(rx.getDoctorQualification()).setFont(regular).setFontSize(10));
            if (rx.getDoctorRegNumber() != null)
                doc.add(new Paragraph("Reg. No: " + rx.getDoctorRegNumber()).setFont(regular).setFontSize(10));

            doc.close();
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("PDF generation failed for prescription {}: {}", rx.getRxReference(), e.getMessage(), e);
            throw new RuntimeException("PDF generation failed: " + e.getMessage(), e);
        }
    }

    private Cell cell(String text, PdfFont font) {
        return new Cell().add(new Paragraph(text).setFont(font).setFontSize(10))
                .setBorder(new SolidBorder(0.5f));
    }

    private String orEmpty(String s) {
        return s != null ? s : "";
    }
}
