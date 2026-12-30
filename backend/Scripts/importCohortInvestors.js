require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const CohortInvestor = require("../models/CohortInvestor");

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
const extractEmails = (value) => String(value || "").toLowerCase()
    .match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g) || [];
const normalizePhone = (value) => {
    const digits = String(value || "").replace(/\D/g, "");
    return digits.length >= 7 ? digits : "";
};
const isNonblank = (record) => record.some((value) => clean(value));
const readCsv = (filePath) => parseCsv(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
const findHeaderRow = (records, predicate, description) => {
    const index = records.findIndex((record) => predicate(record.map((value) => clean(value).toLowerCase())));
    if (index < 0) throw new Error(`Could not find the ${description} header`);
    return index;
};
const findHeaderColumn = (header, predicate, description) => {
    const index = header.findIndex((value) => predicate(clean(value).toLowerCase()));
    if (index < 0) throw new Error(`Could not find the ${description} column`);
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

const matchNdaRecord = (record, indexes) => {
    const emailValues = extractEmails(record.email);
    const phoneValue = normalizePhone(record.phone);
    const matches = [];
    addMatches(matches, indexes.email, emailValues, (value) => clean(value).toLowerCase());
    addMatches(matches, indexes.name, [record.full_name], normalizeName);
    addMatches(matches, indexes.phone, [phoneValue], normalizePhone);

    if (!matches.length) return { status: "unmatched" };
    const candidates = new Set(matches.flatMap((set) => [...set]));
    if (candidates.size === 1) return { status: "matched", id: [...candidates][0], method: "unique" };
    const common = [...matches[0]].filter((id) => matches.every((set) => set.has(id)));
    if (common.length === 1) return { status: "matched", id: common[0], method: "disambiguated" };
    return { status: "ambiguous" };
};

const run = async () => {
    const args = process.argv.slice(2);
    const apply = args.includes("--apply");
    const filePaths = args.filter((argument) => argument !== "--apply" && argument !== "--dry-run");
    if (filePaths.length !== 2) {
        throw new Error(
            "Usage: npm run import-cohort-investors -- <investors-csv> <nda-signers-csv> [--apply]"
        );
    }
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not configured");

    const masterRecords = readCsv(filePaths[0]);
    const masterHeaderRow = findHeaderRow(
        masterRecords,
        (header) => header.includes("full name") &&
            header.filter((value) => value === "email address").length >= 2 &&
            header.some((value) => value.includes("phone number")),
        "investor details"
    );
    const masterHeader = masterRecords[masterHeaderRow].map((value) => clean(value).toLowerCase());
    const emailColumns = masterHeader.reduce((columns, value, index) => {
        if (value === "email address") columns.push(index);
        return columns;
    }, []);
    const masterRows = [];
    for (let index = masterHeaderRow + 1; index < masterRecords.length; index += 1) {
        const cells = masterRecords[index];
        if (!isNonblank(cells)) continue;
        if (cells.length !== masterHeader.length) {
            throw new Error(`Investor CSV record ${index + 1} has ${cells.length} columns; expected ${masterHeader.length}`);
        }
        masterRows.push({
            cohort_year: 2026,
            source_key: `${path.basename(filePaths[0])}:2026:${index + 1}`,
            source_file: path.basename(filePaths[0]),
            source_record_number: index + 1,
            record_type: "MASTER",
            full_name: clean(cells[findHeaderColumn(masterHeader, (value) => value === "full name", "full name")]),
            submission_email: clean(cells[emailColumns[0]]),
            contact_email: clean(cells[emailColumns[1]]),
            phone: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("phone number"), "phone number")]),
            organization_designation: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("organization / designation"), "organization/designation")]),
            linkedin_url: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("linkedin profile"), "LinkedIn profile")]),
            investment_interests: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("industry verticals"), "investment interests")]),
            investment_stages: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("stage of startup growth"), "investment stages")]),
            average_ticket_size: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("average ticket size"), "average ticket size")]),
            strategic_contributions: clean(cells[findHeaderColumn(masterHeader, (value) => value.includes("actively support"), "strategic contributions")]),
        });
        if (!masterRows[masterRows.length - 1].full_name) {
            throw new Error(`Investor CSV record ${index + 1} is missing a full name`);
        }
    }
    if (!masterRows.length) throw new Error("No investor records found after the header row");

    const ndaRecords = readCsv(filePaths[1]);
    const ndaHeaderRow = findHeaderRow(
        ndaRecords,
        (header) => header.includes("full name") &&
            header.some((value) => value.includes("email")) &&
            header.some((value) => value === "contact"),
        "NDA signer"
    );
    const ndaHeader = ndaRecords[ndaHeaderRow].map((value) => clean(value).toLowerCase());
    const ndaRows = [];
    for (let index = ndaHeaderRow + 1; index < ndaRecords.length; index += 1) {
        const cells = ndaRecords[index];
        if (!isNonblank(cells)) continue;
        if (cells.length !== ndaHeader.length) {
            throw new Error(`NDA CSV record ${index + 1} has ${cells.length} columns; expected ${ndaHeader.length}`);
        }
        const record = {
            source_record_number: index + 1,
            full_name: clean(cells[findHeaderColumn(ndaHeader, (value) => value === "full name", "NDA full name")]),
            email: clean(cells[findHeaderColumn(ndaHeader, (value) => value.includes("email"), "NDA email")]),
            phone: clean(cells[findHeaderColumn(ndaHeader, (value) => value === "contact", "NDA contact")]),
        };
        if (!record.full_name) throw new Error(`NDA CSV record ${index + 1} is missing a full name`);
        ndaRows.push(record);
    }

    const indexes = { email: new Map(), name: new Map(), phone: new Map() };
    masterRows.forEach((record, index) => {
        const id = String(index);
        for (const email of [...extractEmails(record.submission_email), ...extractEmails(record.contact_email)]) {
            const matches = indexes.email.get(email) || new Set();
            matches.add(id);
            indexes.email.set(email, matches);
        }
        const normalizedName = normalizeName(record.full_name);
        if (normalizedName) {
            const matches = indexes.name.get(normalizedName) || new Set();
            matches.add(id);
            indexes.name.set(normalizedName, matches);
        }
        const phone = normalizePhone(record.phone);
        if (phone) {
            const matches = indexes.phone.get(phone) || new Set();
            matches.add(id);
            indexes.phone.set(phone, matches);
        }
    });

    const matchedNdaRecords = new Map();
    const report = {
        master_rows: masterRows.length,
        nda_rows: ndaRows.length,
        nda_matched: 0,
        nda_only: 0,
        nda_ambiguous: 0,
        master_rows_not_on_nda_list: 0,
    };
    for (const ndaRecord of ndaRows) {
        const match = matchNdaRecord(ndaRecord, indexes);
        if (match.status === "matched") {
            const sourceKey = masterRows[Number(match.id)].source_key;
            const matched = matchedNdaRecords.get(sourceKey) || [];
            matched.push(ndaRecord);
            matchedNdaRecords.set(sourceKey, matched);
            report.nda_matched += 1;
        } else {
            if (match.status === "ambiguous") report.nda_ambiguous += 1;
            report.nda_only += 1;
        }
    }
    report.master_rows_not_on_nda_list = masterRows.length - matchedNdaRecords.size;

    const ndaOnlyRows = [];
    for (const ndaRecord of ndaRows) {
        const match = matchNdaRecord(ndaRecord, indexes);
        if (match.status === "matched") continue;
        ndaOnlyRows.push({
            cohort_year: 2026,
            source_key: `${path.basename(filePaths[1])}:2026:${ndaRecord.source_record_number}`,
            source_file: path.basename(filePaths[1]),
            source_record_number: ndaRecord.source_record_number,
            record_type: "NDA_ONLY",
            full_name: ndaRecord.full_name,
            contact_email: ndaRecord.email,
            phone: ndaRecord.phone,
            nda_signed: true,
            nda_source_file: path.basename(filePaths[1]),
            nda_source_record_number: ndaRecord.source_record_number,
        });
    }
    report.total_imported_records = masterRows.length + ndaOnlyRows.length;

    if (apply) {
        await mongoose.connect(process.env.MONGO_URI);
        const signedMasterRows = masterRows.map((record) => {
            const ndaMatches = matchedNdaRecords.get(record.source_key) || [];
            const ndaRecord = ndaMatches[0];
            return {
                ...record,
                nda_signed: ndaMatches.length > 0,
                ...(ndaRecord ? {
                    nda_source_file: path.basename(filePaths[1]),
                    nda_source_record_number: ndaRecord.source_record_number,
                } : {}),
            };
        });
        const allRecords = [...signedMasterRows, ...ndaOnlyRows];
        const result = await CohortInvestor.bulkWrite(allRecords.map((record) => ({
            updateOne: {
                filter: { source_key: record.source_key },
                update: { $set: record },
                upsert: true,
            },
        })));
        report.database_inserted = result.upsertedCount;
        report.database_updated = result.modifiedCount;
        report.applied = true;
    } else {
        report.applied = false;
        report.next_step = "Rerun with --apply to import investor details and NDA status.";
    }

    console.log(JSON.stringify(report, null, 2));
};

run()
    .catch((error) => {
        console.error(`Cohort investor import failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
