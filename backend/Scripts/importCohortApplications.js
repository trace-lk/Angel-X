require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const CohortApplication = require("../models/CohortApplication");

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
const canonicalBusinessName = (value) => {
    const name = clean(value);
    const normalized = name.normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    return normalized === "highintegritycarboncreditsprojectmanagement" ? "Kirala-02" : name;
};

const getHeaderIndex = (records) => records.findIndex((record) => {
    const headers = record.map((value) => clean(value).toLowerCase());
    return headers.filter((value) => value === "email address").length === 2 &&
        headers.includes("contact number") &&
        headers.includes("full name of lead entrepreneur");
});

const mapApplication = (cells) => ({
    submission_email: clean(cells[0]),
    journey_status: clean(cells[1]),
    lead_name: clean(cells[2]),
    job_title: clean(cells[3]),
    contact_email: clean(cells[4]),
    phone: clean(cells[5]),
    business_name: canonicalBusinessName(cells[6]),
    website_or_social: clean(cells[7]),
    elevator_pitch: clean(cells[8]),
    demo_video_url: clean(cells[9]),
    investment_sought_lkr: clean(cells[10]),
    equity_offered_percent: clean(cells[11]),
    gross_sales_revenue_ytd_a: clean(cells[12]),
    gross_sales_revenue_ytd_b: clean(cells[13]),
    use_of_funds_and_vision: clean(cells[14]),
});

const run = async () => {
    const csvPath = process.argv[2];
    if (!csvPath) {
        throw new Error("Usage: npm run import-cohort-applications -- <csv-path> [cohort-year] [--dry-run]");
    }
    const cohortYearArgument = process.argv[3] === "--dry-run" ? undefined : process.argv[3];
    const cohortYear = cohortYearArgument === undefined ? 2026 : Number(cohortYearArgument);
    if (!Number.isInteger(cohortYear) || cohortYear < 2000 || cohortYear > 2100) {
        throw new Error("Cohort year must be a whole number between 2000 and 2100");
    }

    const sourceFile = path.basename(csvPath);
    const csvText = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "");
    const records = parseCsv(csvText);
    const headerIndex = getHeaderIndex(records);
    if (headerIndex < 0) {
        throw new Error("Could not find the expected cohort application headers");
    }
    if (records[headerIndex].length !== 15) {
        throw new Error("The application header row does not contain the expected 15 columns");
    }

    const applications = [];
    for (let index = headerIndex + 1; index < records.length; index += 1) {
        const cells = records[index];
        if (cells.every((cell) => !clean(cell))) continue;
        if (cells.length !== 15) {
            throw new Error(`CSV record ${index + 1} has ${cells.length} columns; expected 15`);
        }
        applications.push({
            cohort_year: cohortYear,
            source_file: sourceFile,
            source_record_number: index + 1,
            source_key: `${sourceFile}:${cohortYear}:${index + 1}`,
            ...mapApplication(cells),
        });
    }
    if (!applications.length) throw new Error("No application records found after the header row");

    if (process.argv.includes("--dry-run")) {
        console.log(`CSV validated: ${applications.length} ${cohortYear} cohort applications; no database changes made.`);
        return;
    }

    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not configured");
    await mongoose.connect(process.env.MONGO_URI);
    const result = await CohortApplication.bulkWrite(applications.map((application) => ({
        updateOne: {
            filter: { source_key: application.source_key },
            update: { $set: application },
            upsert: true,
        },
    })));

    console.log(
        `Cohort ${cohortYear} import complete: ${applications.length} records processed, ` +
        `${result.upsertedCount} inserted, ${result.modifiedCount} updated.`
    );
};

run()
    .catch((error) => {
        console.error(`Cohort application import failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
