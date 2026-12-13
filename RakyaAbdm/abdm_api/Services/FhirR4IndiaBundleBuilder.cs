using System.Text.Json;
using RakyaAbdm.Api.Models;

namespace RakyaAbdm.Api.Services
{
    /// <summary>
    /// NRCeS India ABDM HL7 FHIR R4 Document Bundle Builder (v6.5.0 IG compliant structure).
    /// Supports all 8 NHA-mandated HMIS HI types + PDF-wrapped HealthDocumentRecord / DischargeSummary / DiagnosticReport.
    /// </summary>
    public class FhirR4IndiaBundleBuilder
    {
        private static readonly JsonSerializerOptions PrettyJson = new()
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public static string GetProfileUrl(string hiType) => hiType switch
        {
            "OPConsultation" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/OPConsultRecord",
            "DiagnosticReport" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/DiagnosticReportRecord",
            "DischargeSummary" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/DischargeSummaryRecord",
            "Prescription" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/PrescriptionRecord",
            "Invoice" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/InvoiceRecord",
            "ImmunizationRecord" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/ImmunizationRecord",
            "WellnessRecord" => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/WellnessRecord",
            _ => "https://nrces.in/ndhm/fhir/r4/StructureDefinition/HealthDocumentRecord"
        };

        private static (string Code, string Display) GetSnomedDocType(string hiType) => hiType switch
        {
            "OPConsultation" => ("371530004", "Clinical consultation report"),
            "DiagnosticReport" => ("721981007", "Diagnostic studies report"),
            "DischargeSummary" => ("373942005", "Discharge summary"),
            "Prescription" => ("440545006", "Prescription record"),
            "Invoice" => ("734163000", "Healthcare invoice record"),
            "ImmunizationRecord" => ("41000179103", "Immunization record"),
            "WellnessRecord" => ("419891008", "Wellness record"),
            _ => ("419891008", "Health document record")
        };

        public (string ProfileUrl, string FhirBundleJson) BuildDocumentBundle(
            HfrFacilityDto facility,
            string hospitalPid,
            string patientName,
            string? abhaNumber,
            string? abhaAddress,
            string hiType,
            string careContextRef,
            string displayTitle,
            DateTime visitDate,
            string? doctorName,
            string? hprDoctorId,
            string? clinicalNotes,
            decimal? netAmount,
            string? pdfFileName,
            string? pdfBase64)
        {
            var profileUrl = GetProfileUrl(hiType);
            var (snomedCode, snomedDisplay) = GetSnomedDocType(hiType);

            var bundleId = Guid.NewGuid().ToString();
            var compId = Guid.NewGuid().ToString();
            var patId = Guid.NewGuid().ToString();
            var orgId = Guid.NewGuid().ToString();
            var pracId = Guid.NewGuid().ToString();
            var encId = Guid.NewGuid().ToString();
            var primaryItemId = Guid.NewGuid().ToString();
            var nowIso = visitDate.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss+05:30");

            var entries = new List<object>();
            var sectionEntries = new List<object>();

            // 1. Composition (Mandatory first entry of every FHIR Document Bundle)
            string primaryResourceType = !string.IsNullOrWhiteSpace(pdfBase64)
                ? "DocumentReference"
                : hiType == "Invoice"
                    ? "Invoice"
                    : hiType == "DiagnosticReport"
                        ? "DiagnosticReport"
                        : "DocumentReference";

            sectionEntries.Add(new { reference = $"{primaryResourceType}/{primaryItemId}" });

            entries.Add(new
            {
                fullUrl = $"urn:uuid:{compId}",
                resource = new
                {
                    resourceType = "Composition",
                    id = compId,
                    meta = new { profile = new[] { profileUrl } },
                    status = "final",
                    type = new
                    {
                        coding = new[]
                        {
                            new { system = "http://snomed.info/sct", code = snomedCode, display = snomedDisplay }
                        }
                    },
                    subject = new { reference = $"Patient/{patId}", display = patientName },
                    encounter = new { reference = $"Encounter/{encId}" },
                    date = nowIso,
                    author = new[]
                    {
                        new { reference = $"Practitioner/{pracId}", display = doctorName ?? "Duty Medical Officer" }
                    },
                    title = displayTitle,
                    custodian = new { reference = $"Organization/{orgId}", display = facility.HospitalName },
                    section = new[]
                    {
                        new
                        {
                            title = $"{hiType} Clinical / Billing Record",
                            code = new
                            {
                                coding = new[]
                                {
                                    new { system = "http://snomed.info/sct", code = snomedCode, display = snomedDisplay }
                                }
                            },
                            entry = sectionEntries
                        }
                    }
                }
            });

            // 2. Patient Resource (with ABHA + Hospital UHID identifiers)
            var patientIdentifiers = new List<object>
            {
                new { system = $"https://{facility.HospitalCode.ToLowerInvariant()}.fintalcloud.in/uhid", value = hospitalPid }
            };
            if (!string.IsNullOrWhiteSpace(abhaNumber))
            {
                patientIdentifiers.Add(new { system = "https://healthid.ndhm.gov.in", value = abhaNumber });
            }
            if (!string.IsNullOrWhiteSpace(abhaAddress))
            {
                patientIdentifiers.Add(new { system = "https://phr.abdm.gov.in", value = abhaAddress });
            }

            entries.Add(new
            {
                fullUrl = $"urn:uuid:{patId}",
                resource = new
                {
                    resourceType = "Patient",
                    id = patId,
                    meta = new { profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient" } },
                    identifier = patientIdentifiers,
                    name = new[] { new { text = patientName } }
                }
            });

            // 3. Organization Resource (Mapped to NHA HFR Facility ID)
            entries.Add(new
            {
                fullUrl = $"urn:uuid:{orgId}",
                resource = new
                {
                    resourceType = "Organization",
                    id = orgId,
                    meta = new { profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/Organization" } },
                    identifier = new[]
                    {
                        new { system = "https://facility.abdm.gov.in", value = facility.HfrFacilityId }
                    },
                    name = facility.HospitalName,
                    address = new[]
                    {
                        new { city = facility.City ?? "Karnataka", state = facility.StateName ?? "Karnataka", country = "IN" }
                    }
                }
            });

            // 4. Practitioner Resource (Mapped to NHA HPR Doctor ID)
            entries.Add(new
            {
                fullUrl = $"urn:uuid:{pracId}",
                resource = new
                {
                    resourceType = "Practitioner",
                    id = pracId,
                    meta = new { profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/Practitioner" } },
                    identifier = new[]
                    {
                        new { system = "https://hpr.abdm.gov.in", value = hprDoctorId ?? "19-4821-0001-0001" }
                    },
                    name = new[] { new { text = doctorName ?? "Duty Medical Officer" } }
                }
            });

            // 5. Encounter Resource (Care Context reference)
            entries.Add(new
            {
                fullUrl = $"urn:uuid:{encId}",
                resource = new
                {
                    resourceType = "Encounter",
                    id = encId,
                    meta = new { profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/Encounter" } },
                    identifier = new[] { new { value = careContextRef } },
                    status = "finished",
                    @class = new
                    {
                        system = "http://terminology.hl7.org/CodeSystem/v3-ActCode",
                        code = hiType == "DischargeSummary" ? "IMP" : "AMB",
                        display = hiType == "DischargeSummary" ? "inpatient encounter" : "ambulatory"
                    },
                    subject = new { reference = $"Patient/{patId}" },
                    period = new { start = nowIso, end = nowIso }
                }
            });

            // 6. Primary Clinical / Billing Resource (Invoice, DiagnosticReport, or PDF-wrapped DocumentReference)
            if (primaryResourceType == "Invoice")
            {
                entries.Add(new
                {
                    fullUrl = $"urn:uuid:{primaryItemId}",
                    resource = new
                    {
                        resourceType = "Invoice",
                        id = primaryItemId,
                        status = "issued",
                        subject = new { reference = $"Patient/{patId}" },
                        date = nowIso,
                        issuer = new { reference = $"Organization/{orgId}" },
                        totalNet = new { value = netAmount ?? 0m, currency = "INR" },
                        note = new[] { new { text = clinicalNotes ?? displayTitle } }
                    }
                });
            }
            else if (primaryResourceType == "DiagnosticReport")
            {
                entries.Add(new
                {
                    fullUrl = $"urn:uuid:{primaryItemId}",
                    resource = new
                    {
                        resourceType = "DiagnosticReport",
                        id = primaryItemId,
                        meta = new { profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/DiagnosticReportLab" } },
                        status = "final",
                        code = new { text = displayTitle },
                        subject = new { reference = $"Patient/{patId}" },
                        effectiveDateTime = nowIso,
                        performer = new[] { new { reference = $"Organization/{orgId}" } },
                        conclusion = clinicalNotes ?? $"Diagnostic report finalized at {facility.HospitalName}."
                    }
                });
            }
            else
            {
                var attachedContent = !string.IsNullOrWhiteSpace(pdfBase64)
                    ? new
                    {
                        contentType = "application/pdf",
                        language = "en-IN",
                        data = pdfBase64.Length > 200000 ? pdfBase64[..200000] : pdfBase64,
                        title = pdfFileName ?? $"{careContextRef}.pdf"
                    }
                    : new
                    {
                        contentType = "text/plain",
                        language = "en-IN",
                        data = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(clinicalNotes ?? displayTitle)),
                        title = $"{careContextRef}.txt"
                    };

                entries.Add(new
                {
                    fullUrl = $"urn:uuid:{primaryItemId}",
                    resource = new
                    {
                        resourceType = "DocumentReference",
                        id = primaryItemId,
                        meta = new { profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentReference" } },
                        status = "current",
                        type = new
                        {
                            coding = new[]
                            {
                                new { system = "http://snomed.info/sct", code = snomedCode, display = snomedDisplay }
                            }
                        },
                        subject = new { reference = $"Patient/{patId}" },
                        date = nowIso,
                        author = new[] { new { reference = $"Practitioner/{pracId}" } },
                        custodian = new { reference = $"Organization/{orgId}" },
                        description = clinicalNotes ?? displayTitle,
                        content = new[] { new { attachment = attachedContent } }
                    }
                });
            }

            var bundle = new
            {
                resourceType = "Bundle",
                id = bundleId,
                meta = new
                {
                    versionId = "1",
                    lastUpdated = nowIso,
                    profile = new[] { "https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle" }
                },
                identifier = new
                {
                    system = $"https://abdm.fintalcloud.in/bundles/{facility.HfrFacilityId}",
                    value = careContextRef
                },
                type = "document",
                timestamp = nowIso,
                entry = entries
            };

            return (profileUrl, JsonSerializer.Serialize(bundle, PrettyJson));
        }
    }
}
