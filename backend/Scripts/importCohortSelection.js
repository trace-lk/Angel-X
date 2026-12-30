require("dotenv").config();
const fs = require("fs");
const mongoose = require("mongoose");
const CohortApplication = require("../models/CohortApplication");
const CohortSelectionSummary = require("../models/CohortSelectionSummary");

const parseCsv = (text) => {
    const records = [];
    let record = [];
    let field = "";
    let insideQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];
        if (insideQuotes) {
            if (character === '"' && text[index + 1] === '"') {
                field += '"';
                index += 1;
            } else if (character === '"') {
                insideQuotes = false;
            } else {
                field += character;
            }
        } else if (character === '"' && field.length === 0) {
            insideQuotes = true;
        } else if (character === ",") {
            record.push(field);
            field = "";
        } else if (character === "\n" || character === "\r") {
            record.push(field);
            records.push(record);
            record = [];
            field = "";
            if (character === "\r" && text[index + 1] === "\n") index += 1;
        } else {
            field += character;
        }
    }

    if (insideQuotes) throw new Error("CSV contains an unclosed quoted field");
    if (field.length || record.length) {
        record.push(field);
        records.push(record);
    }
    return records;
};

const clean = (value) => String(value || "").trim();
const normalizeName = (value) => clean(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const normalizeCompanyName = (value) => {
    const normalized = normalizeName(value);
    return normalized === "highintegritycarboncreditsprojectmanagement"
        ? normalizeName("Kirala-02")
        : normalized;
};
const extractEmails = (value) => String(value || "").toLowerCase()
    .match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g) || [];
const normalizePhone = (value) => {
    const digits = String(value || "").replace(/\D/g, "");
    return digits.length >= 7 ? digits : "";
};
const isNonblank = (record) => record.some((value) => clean(value));
const findHeaderColumn = (header, predicate, description) => {
    const index = header.findIndex((value) => predicate(clean(value).toLowerCase()));
    if (index < 0) throw new Error(`Could not find the ${description} column`);
    return index;
};
const readCsv = (filePath) => parseCsv(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
const findHeaderRow = (records, predicate, description) => {
    const index = records.findIndex((record) => predicate(record.map((value) => clean(value).toLowerCase())));
    if (index < 0) throw new Error(`Could not find the ${description} header`);
    return index;
};
const createRows = (records, start, end, columns) => records.slice(start, end)
    .filter(isNonblank)
    .map((cells) => ({
        company: cells[columns.company] || "",
        founder: cells[columns.founder] || "",
        email: columns.email === undefined ? "" : cells[columns.email] || "",
        contact: columns.contact === undefined ? "" : cells[columns.contact] || "",
    }));

const buildIndex = (applications, field, normalize) => {
    const index = new Map();
    for (const application of applications) {
        const value = normalize(application[field]);
        if (!value) continue;
        const matches = index.get(value) || new Set();
        matches.add(String(application._id));
        index.set(value, matches);
    }
    return index;
};

const addMatches = (target, index, values, normalize) => {
    const matches = new Set();
    for (const value of values) {
        const normalized = normalize(value);
        if (normalized && index.has(normalized)) {
            index.get(normalized).forEach((id) => matches.add(id));
        }
    }
    if (matches.size) target.push(matches);
};

const matchApplication = (row, indexes, allowFounderOnlyMatch = false) => {
    const companyKey = normalizeCompanyName(row.company);
    const sourceEmails = [...extractEmails(row.email), ...extractEmails(row.contact)];
    const contactPhone = normalizePhone(row.contact);
    const hasContactMatch = sourceEmails.some((email) => indexes.email.has(email)) ||
        (contactPhone && indexes.phone.has(contactPhone));
    if (companyKey && !indexes.company.has(companyKey) && !hasContactMatch && !allowFounderOnlyMatch) {
        return { status: "unmatched" };
    }

    const identityMatches = [];
    addMatches(identityMatches, indexes.company, [row.company], normalizeCompanyName);
    addMatches(identityMatches, indexes.founder, [row.founder], normalizeName);
    addMatches(identityMatches, indexes.email, sourceEmails, (value) => clean(value).toLowerCase());
    addMatches(identityMatches, indexes.phone, [contactPhone], normalizePhone);

    if (identityMatches.length === 0) return { status: "unmatched" };

    const candidates = new Set(identityMatches.flatMap((matches) => [...matches]));
    if (candidates.size === 1) return { status: "matched", id: [...candidates][0] };

    const common = [...identityMatches[0]].filter((id) =>
        identityMatches.every((matches) => matches.has(id))
    );
    if (common.length === 1) return { status: "matched", id: common[0] };
    return { status: "ambiguous", candidateIds: [...candidates] };
};

const normalizeCompanyKey = (application) => {
    const company = normalizeCompanyName(application.business_name);
    return company || `application:${application._id}`;
};

const run = async () => {
    const args = process.argv.slice(2);
    const apply = args.includes("--apply");
    const paths = args.filter((argument) => argument !== "--apply" && argument !== "--dry-run");
    if (paths.length !== 2) {
        throw new Error(
            "Usage: npm run import-cohort-selection -- <rounds-1-2-csv> <mini-and-final-csv> [--apply]"
        );
    }
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not configured");

    const roundsRecords = readCsv(paths[0]);
    const roundsHeaderRow = findHeaderRow(
        roundsRecords,
        (header) => header.some((value) => value.includes("startup name / identity")) &&
            header.some((value) => value === "email"),
        "Rounds 1 & 2"
    );
    const roundsHeader = roundsRecords[roundsHeaderRow].map((value) => clean(value).toLowerCase());
    const roundTwoMarkerRow = roundsRecords.findIndex((record, index) => index > roundsHeaderRow &&
        record.some((value) => /\b2nd\s+round\b|\bsecond\s+round\b/i.test(clean(value))));
    if (roundTwoMarkerRow < 0) {
        throw new Error("Could not find the Round 2 marker in the selection CSV");
    }
    const roundColumns = {
        company: findHeaderColumn(roundsHeader, (value) => value.includes("startup name / identity"), "company"),
        email: findHeaderColumn(roundsHeader, (value) => value === "email", "email"),
        founder: findHeaderColumn(roundsHeader, (value) => value.includes("lead entrepreneur"), "founder"),
    };
    const roundOneRows = createRows(roundsRecords, roundsHeaderRow + 1, roundTwoMarkerRow, roundColumns);
    // The Round 2 block has startup and founder names in different columns from the Round 1 table.
    const roundTwoRows = createRows(roundsRecords, roundTwoMarkerRow + 1, undefined, {
        company: 2,
        founder: 1,
    });

    const pitchRecords = readCsv(paths[1]);
    const miniHeaderRow = findHeaderRow(
        pitchRecords,
        (header) => header.some((value) => value.includes("participant") && value.includes("founder")) &&
            header.some((value) => value === "email") &&
            header.some((value) => value.includes("contact")),
        "Mini Pitch"
    );
    const finalHeaderRow = pitchRecords.findIndex((record, index) => index > miniHeaderRow &&
        record.some((value) => clean(value).toLowerCase().includes("participant") &&
            clean(value).toLowerCase().includes("founder")) &&
        record.some((value) => clean(value).toLowerCase().includes("time slot")));
    if (finalHeaderRow < 0) throw new Error("Could not find the Final Investor Pitch header");
    const miniEndMarkerRow = pitchRecords.findIndex((record, index) => index > miniHeaderRow &&
        index < finalHeaderRow &&
        record.filter((value) => clean(value)).length === 1 &&
        record.some((value) => /final\s*(investor\s*)?pitch/i.test(clean(value))));

    const miniHeader = pitchRecords[miniHeaderRow].map((value) => clean(value).toLowerCase());
    const miniRows = createRows(pitchRecords, miniHeaderRow + 1, miniEndMarkerRow < 0 ? finalHeaderRow : miniEndMarkerRow, {
        founder: findHeaderColumn(miniHeader, (value) => value.includes("participant") && value.includes("founder"), "participant/founder"),
        company: findHeaderColumn(miniHeader, (value) => value.includes("startup"), "startup"),
        email: findHeaderColumn(miniHeader, (value) => value === "email", "email"),
        contact: findHeaderColumn(miniHeader, (value) => value.includes("contact"), "contact"),
    });
    const finalHeader = pitchRecords[finalHeaderRow].map((value) => clean(value).toLowerCase());
    const finalRows = createRows(pitchRecords, finalHeaderRow + 1, undefined, {
        founder: findHeaderColumn(finalHeader, (value) => value.includes("participant") && value.includes("founder"), "participant/founder"),
        company: findHeaderColumn(finalHeader, (value) => value.includes("startup"), "startup"),
    });

    await mongoose.connect(process.env.MONGO_URI);
    const applications = await CohortApplication.find({ cohort_year: 2026 })
        .select("business_name lead_name submission_email contact_email phone")
        .lean();
    const applicationsById = new Map(applications.map((application) => [String(application._id), application]));
    const indexes = {
        company: buildIndex(applications, "business_name", normalizeCompanyName),
        founder: buildIndex(applications, "lead_name", normalizeName),
        email: new Map(),
        phone: buildIndex(applications, "phone", normalizePhone),
    };
    for (const application of applications) {
        for (const value of [application.submission_email, application.contact_email]) {
            for (const email of extractEmails(value)) {
                const matches = indexes.email.get(email) || new Set();
                matches.add(String(application._id));
                indexes.email.set(email, matches);
            }
        }
    }

    const classifications = new Map();
    const summarize = (rows, stage, allowFounderOnlyMatch = false) => {
        const summary = {
            rows: rows.length,
            matched_rows: 0,
            matched_applications: 0,
            matched_companies: 0,
            duplicate_identity_rows: 0,
            ambiguous: 0,
            unmatched: 0,
        };
        const matchedIds = new Set();
        const matchedCompanies = new Set();
        for (const row of rows) {
            const match = matchApplication(row, indexes, allowFounderOnlyMatch);
            let matchedApplicationIds = match.status === "matched" ? [match.id] : [];
            if (match.status === "ambiguous") {
                const candidates = match.candidateIds.map((id) => applicationsById.get(id));
                const companyNames = new Set(candidates.map((application) => normalizeName(application?.business_name)).filter(Boolean));
                const founderNames = new Set(candidates.map((application) => normalizeName(application?.lead_name)).filter(Boolean));
                if (companyNames.size === 1 && founderNames.size === 1 &&
                    candidates.every((application) => application && normalizeName(application.business_name) && normalizeName(application.lead_name))) {
                    matchedApplicationIds = match.candidateIds;
                    summary.duplicate_identity_rows += 1;
                }
            }
            if (matchedApplicationIds.length) {
                summary.matched_rows += 1;
                for (const id of matchedApplicationIds) {
                    const application = applicationsById.get(id);
                    matchedIds.add(id);
                    matchedCompanies.add(normalizeCompanyKey(application));
                    const stages = classifications.get(id) || new Set();
                    stages.add(stage);
                    classifications.set(id, stages);
                }
                continue;
            }
            if (match.status !== "matched") {
                summary[match.status] += 1;
                continue;
            }
        }
        summary.matched_applications = matchedIds.size;
        summary.matched_companies = matchedCompanies.size;
        return summary;
    };

    const report = {
        cohort_applications: applications.length,
        round_1: summarize(roundOneRows, "ROUND_1"),
        round_2: summarize(roundTwoRows, "ROUND_2"),
        mini_pitch: summarize(miniRows, "MINI_PITCH"),
        final_investor_pitch: summarize(finalRows, "ANGEL_X_FINALIST", true),
    };

    if (apply) {
        const updates = applications.map((application) => ({
            updateOne: {
                filter: { _id: application._id },
                update: {
                    $set: {
                        selection_stages: [...(classifications.get(String(application._id)) || [])],
                    },
                },
            },
        }));
        const result = updates.length ? await CohortApplication.bulkWrite(updates) : { modifiedCount: 0 };
        await CohortSelectionSummary.findOneAndUpdate(
            { cohort_year: 2026 },
            {
                $set: {
                    round_1_count: report.round_1.matched_rows,
                    round_2_count: report.round_2.matched_rows,
                    mini_pitch_count: report.mini_pitch.matched_rows,
                    final_investor_pitch_count: report.final_investor_pitch.matched_rows,
                },
            },
            { upsert: true, runValidators: true }
        );
        report.database_updates = result.modifiedCount;
        report.applied = true;
    } else {
        report.applied = false;
        report.next_step = "Rerun with --apply to update application stages and the dashboard participant counts.";
    }

    console.log(JSON.stringify(report, null, 2));
};

run()
    .catch((error) => {
        console.error(`Cohort selection import failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
