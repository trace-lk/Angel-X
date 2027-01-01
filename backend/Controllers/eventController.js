const mongoose = require("mongoose");
const { stat } = require("node:fs/promises");
const path = require("node:path");
const Event = require("../models/Event");
const EventParticipant = require("../models/EventsParticipant");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const User = require("../models/User");
const { notifyUsers, logAdminActivity } = require("../services/notificationService");
const { sendEmail } = require("../services/emailService");

const getUserCohort = async (user) => {
    if (user.role === "STARTUP") return (await Startup.findOne({ user: user.id }).select("cohort"))?.cohort;
    if (user.role === "INVESTOR") return (await Investor.findOne({ user: user.id }).select("cohort"))?.cohort;
    return null;
};

const userCanAccessEvent = async (user, event) => {
    if (user.role === "TRACE ADMIN") return true;
    if (!event.target_audience?.includes(user.role)) return false;
    if (!event.cohort) return true;
    const cohortId = await getUserCohort(user);
    return Boolean(cohortId && String(cohortId) === String(event.cohort._id || event.cohort));
};

const parsePublicListing = (value) => {
    if (value === undefined) return { value: undefined };
    if (value === true || value === "true") return { value: true };
    if (value === false || value === "false") return { value: false };
    return { error: "Public listing must be true or false" };
};

const parseArrayField = (value, fieldName) => {
    if (value === undefined) return { value: undefined };
    let parsed = value;
    if (typeof parsed === "string") {
        try {
            parsed = JSON.parse(parsed);
        } catch {
            return { error: `${fieldName} must be a JSON array` };
        }
    }
    if (!Array.isArray(parsed)) return { error: `${fieldName} must be an array` };
    return { value: parsed };
};

const parseAgenda = (value) => {
    const parsed = parseArrayField(value, "Agenda");
    if (parsed.error || parsed.value === undefined) return parsed;
    if (parsed.value.length > 100) return { error: "Agenda cannot contain more than 100 items" };
    const agenda = [];
    for (const item of parsed.value) {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            return { error: "Each agenda item must include a title and optional time" };
        }
        const time = String(item.time || "").trim();
        const title = String(item.title || "").trim();
        if (!title || title.length > 500 || time.length > 50) {
            return { error: "Agenda items need a title of 1–500 characters and a time of at most 50 characters" };
        }
        agenda.push({ time, title });
    }
    return { value: agenda };
};

const parseHighlights = (value) => {
    const parsed = parseArrayField(value, "Highlights");
    if (parsed.error || parsed.value === undefined) return parsed;
    if (parsed.value.length > 30) return { error: "Highlights cannot contain more than 30 items" };
    const highlights = parsed.value.map((highlight) => String(highlight || "").trim()).filter(Boolean);
    if (highlights.some((highlight) => highlight.length > 500)) {
        return { error: "Each event highlight must be at most 500 characters" };
    }
    return { value: highlights };
};

const createEvent = async (req, res) => {
    try {
        let { target_audience, cohort, photos, image_url, event_date, ...rest } = req.body;
        const publicListing = parsePublicListing(rest.public_listing);
        if (publicListing.error) return res.status(400).json({ success: false, message: publicListing.error });
        if (publicListing.value !== undefined) rest.public_listing = publicListing.value;
        const agenda = parseAgenda(rest.agenda);
        if (agenda.error) return res.status(400).json({ success: false, message: agenda.error });
        if (agenda.value !== undefined) rest.agenda = agenda.value;
        const highlights = parseHighlights(rest.highlights);
        if (highlights.error) return res.status(400).json({ success: false, message: highlights.error });
        if (highlights.value !== undefined) rest.highlights = highlights.value;

        if (typeof target_audience === "string") {
            try {
                target_audience = JSON.parse(target_audience);
            } catch (e) {
                target_audience = target_audience.split(",").map((s) => s.trim()).filter(Boolean);
            }
        }

        let eventImageUrl = image_url;
        if (req.file) {
            eventImageUrl = `/uploads/${req.file.filename}`;
        }

        let eventPhotos = [];
        if (Array.isArray(photos)) {
            eventPhotos = photos;
        } else if (typeof photos === "string" && photos.trim()) {
            try {
                eventPhotos = JSON.parse(photos);
            } catch (e) {
                eventPhotos = [photos];
            }
        }
        if (eventImageUrl && !eventPhotos.includes(eventImageUrl)) {
            eventPhotos.unshift(eventImageUrl);
        }

        // Clean & parse event_date safely
        let parsedDate = undefined;
        if (event_date && event_date !== "" && event_date !== "null" && event_date !== "undefined") {
            const d = new Date(event_date);
            if (!isNaN(d.getTime())) {
                parsedDate = d;
            }
        }

        // Clean cohort ObjectId safely
        const parsedCohort =
            cohort &&
            cohort !== "" &&
            cohort !== "null" &&
            cohort !== "undefined" &&
            mongoose.Types.ObjectId.isValid(cohort)
                ? cohort
                : undefined;

        // Clean empty strings on optional string fields
        ["start_time", "end_time", "venue", "address", "meeting_link", "speaker", "description", "full_description"].forEach((f) => {
            if (rest[f] === "" || rest[f] === "null" || rest[f] === "undefined") {
                delete rest[f];
            }
        });

        const event = await Event.create({
            ...rest,
            event_date: parsedDate,
            cohort: parsedCohort,
            target_audience: Array.isArray(target_audience) && target_audience.length > 0 ? target_audience : ["STARTUP", "INVESTOR"],
            image_url: eventImageUrl,
            photos: eventPhotos,
            created_by: req.user.id,
        });

        await logAdminActivity({
            admin: req.user.id,
            action: "CREATED_EVENT",
            details: event.event_name,
            related_id: event._id,
        });

        return res.status(201).json({ success: true, message: "Event created successfully", data: event });
    } catch (error) {
        console.error("Failed to create event:", error);

        return res.status(400).json({ success: false, message: error.message || "Failed to create event", error: error.message });
    }
};

const updateEvent = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }

        const allowedEventFields = [
            "event_name", "event_type", "description", "full_description", "highlights",
            "agenda", "event_date", "start_time", "end_time", "venue", "address",
            "meeting_link", "speaker", "status", "target_audience", "cohort",
            "image_url", "photos", "materials", "public_listing",
        ];
        const updates = Object.fromEntries(
            Object.entries(req.body || {}).filter(([field]) => allowedEventFields.includes(field))
        );
        const publicListing = parsePublicListing(updates.public_listing);
        if (publicListing.error) return res.status(400).json({ success: false, message: publicListing.error });
        if (publicListing.value !== undefined) updates.public_listing = publicListing.value;
        const agenda = parseAgenda(updates.agenda);
        if (agenda.error) return res.status(400).json({ success: false, message: agenda.error });
        if (agenda.value !== undefined) updates.agenda = agenda.value;
        const highlights = parseHighlights(updates.highlights);
        if (highlights.error) return res.status(400).json({ success: false, message: highlights.error });
        if (highlights.value !== undefined) updates.highlights = highlights.value;

        if (typeof updates.target_audience === "string") {
            try {
                updates.target_audience = JSON.parse(updates.target_audience);
            } catch (e) {
                updates.target_audience = updates.target_audience.split(",").map((s) => s.trim()).filter(Boolean);
            }
        }

        if (req.file) {
            updates.image_url = `/uploads/${req.file.filename}`;
            let currentPhotos = Array.isArray(updates.photos) ? updates.photos : [];
            if (!currentPhotos.includes(updates.image_url)) {
                currentPhotos.unshift(updates.image_url);
            }
            updates.photos = currentPhotos;
        } else if (updates.image_url) {
            let currentPhotos = Array.isArray(updates.photos) ? updates.photos : [];
            if (!currentPhotos.includes(updates.image_url)) {
                currentPhotos.unshift(updates.image_url);
            }
            updates.photos = currentPhotos;
        }

        if (updates.cohort !== undefined) {
            if (
                updates.cohort &&
                updates.cohort !== "" &&
                updates.cohort !== "null" &&
                updates.cohort !== "undefined" &&
                mongoose.Types.ObjectId.isValid(updates.cohort)
            ) {
                updates.cohort = updates.cohort;
            } else {
                updates.cohort = undefined;
            }
        }

        if (updates.event_date !== undefined) {
            if (updates.event_date && updates.event_date !== "" && updates.event_date !== "null") {
                const d = new Date(updates.event_date);
                updates.event_date = !isNaN(d.getTime()) ? d : undefined;
            } else {
                updates.event_date = undefined;
            }
        }

        const event = await Event.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }

        return res.json({ success: true, message: "Event updated successfully", data: event });
    } catch (error) {
        return res.status(400).json({ success: false, message: "Failed to update event", error: error.message });
    }
};

const setEventStatus = async (req, res, status) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }

        const event = await Event.findByIdAndUpdate(id, { status }, { new: true });

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }

        await logAdminActivity({
            admin: req.user.id,
            action: `EVENT_${status}`,
            details: event.event_name,
            related_id: event._id,
        });

        return res.json({ success: true, message: `Event marked as ${status.toLowerCase()}`, data: event });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update event status" });
    }
};

const cancelEvent = (req, res) => setEventStatus(req, res, "CANCELLED");
const completeEvent = (req, res) => setEventStatus(req, res, "COMPLETED");

// A restored database can contain event images that are missing from local storage.
// Omit those references from public responses without changing the saved event.
const publicEventPhotos = async (event) => {
    const sources = [...new Set([event.image_url, ...(event.photos || [])].filter(Boolean))];
    const available = await Promise.all(sources.map(async (src) => {
        if (!src.startsWith("/uploads/")) return src;
        const filename = src.slice("/uploads/".length);
        if (!/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(filename)) return null;
        try {
            const file = await stat(path.join(__dirname, "..", "uploads", filename));
            return file.isFile() ? src : null;
        } catch (error) {
            if (error.code !== "ENOENT") console.error("Could not read event photo:", error.code);
            return null;
        }
    }));
    const photos = available.filter(Boolean);
    return { ...event, image_url: photos[0], photos };
};

const getPublicEvents = async (req, res) => {
    try {
        const events = await Event.find({ public_listing: true })
            .select("event_name event_type description full_description highlights agenda event_date start_time end_time venue address speaker status image_url photos public_listing")
            .sort({ event_date: 1 })
            .lean();

        return res.json({ success: true, data: await Promise.all(events.map(publicEventPhotos)) });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve events" });
    }
};

const getPublicEventById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }
        const event = await Event.findOne({ _id: req.params.id, public_listing: true })
            .select("event_name event_type description full_description highlights agenda event_date start_time end_time venue address speaker image_url photos status")
            .lean();
        if (!event) return res.status(404).json({ success: false, message: "Event not found" });
        return res.json({ success: true, data: await publicEventPhotos(event) });
    } catch (error) {
        console.error("Failed to retrieve public event:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve event" });
    }
};

const getEvents = async (req, res) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const filter = {};

        if (status) filter.status = status;

        const events = await Event.find(filter)
            .populate("cohort", "cohort_name year")
            .sort({ event_date: 1 });

        let participations = [];
        if (req.user && req.user.id) {
            participations = await EventParticipant.find({ user: req.user.id }).select("event attendece_status");
        }

        const data = await Promise.all(events.map(async (event) => {
            const p = participations.find((item) => String(item.event) === String(event._id));
            const hasAccess = await userCanAccessEvent(req.user, event);
            const eventData = event.toObject();
            if (!hasAccess) {
                eventData.is_online = Boolean(eventData.meeting_link);
                delete eventData.meeting_link;
                eventData.materials = [];
            }
            return {
                ...eventData,
                has_access: hasAccess,
                attendece_status: p ? p.attendece_status : undefined,
            };
        }));

        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve events" });
    }
};

const getEvent = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }

        const event = await Event.findById(id).populate("cohort", "cohort_name year");

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }
        const hasAccess = await userCanAccessEvent(req.user, event);

        const [participants, participantCount, userParticipation] = await Promise.all([
            req.user.role === "TRACE ADMIN"
                ? EventParticipant.find({ event: id }).populate("user", "email role").sort({ registered_at: -1 })
                : Promise.resolve([]),
            EventParticipant.countDocuments({ event: id }),
            EventParticipant.findOne({ event: id, user: req.user.id }).select("attendece_status"),
        ]);

        const eventData = event.toObject();
        if (!hasAccess) {
            eventData.is_online = Boolean(eventData.meeting_link);
            delete eventData.meeting_link;
            eventData.materials = [];
        }
        return res.json({
            success: true,
            data: {
                ...eventData,
                has_access: hasAccess,
                participants,
                participant_count: participantCount,
                attendece_status: userParticipation ? userParticipation.attendece_status : undefined,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve event" });
    }
};

const getMyEvents = async (req, res) => {
    try {
        const participations = await EventParticipant.find({ user: req.user.id }).select("event attendece_status");
        const eventIds = participations.map((p) => p.event);

        const eventFilter = { _id: { $in: eventIds } };
        if (req.user.role !== "TRACE ADMIN") {
            eventFilter.target_audience = req.user.role;
            const cohortId = await getUserCohort(req.user);
            eventFilter.$or = cohortId
                ? [{ cohort: null }, { cohort: cohortId }]
                : [{ cohort: null }];
        }
        const events = await Event.find(eventFilter)
            .populate("cohort", "cohort_name year")
            .sort({ event_date: 1 });

        const data = events.map((event) => {
            const participation = participations.find((p) => String(p.event) === String(event._id));
            return { ...event.toObject(), attendece_status: participation ? participation.attendece_status : undefined };
        });

        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve your events" });
    }
};

const registerForEvent = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }

        const event = await Event.findById(id);

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }
        if (!event.target_audience.includes(req.user.role)) {
            return res.status(403).json({ success: false, message: "This event is not available to your account type" });
        }
        if (event.cohort && String(await getUserCohort(req.user)) !== String(event.cohort)) {
            return res.status(403).json({ success: false, message: "This event is not available to your cohort" });
        }
        if (["CANCELLED", "COMPLETED"].includes(event.status)) {
            return res.status(409).json({ success: false, message: "Registration is closed for this event" });
        }

        let participant = await EventParticipant.findOne({ event: id, user: req.user.id });

        const newStatus = event.status === "ONGOING" ? "ATTENDED" : "REGISTERED";

        if (participant) {
            participant.attendece_status = newStatus;
            if (!participant.registered_at) {
                participant.registered_at = new Date();
            }
            await participant.save();
        } else {
            participant = await EventParticipant.create({
                event: id,
                user: req.user.id,
                attendece_status: newStatus,
                registered_at: new Date(),
            });
        }

        return res.json({ success: true, message: "You are registered for this event", data: participant });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to register for event" });
    }
};

const addEventMaterials = async (req, res) => {
    try {
        const { id } = req.params;
        const { photos, materials } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }

        const isSafeAssetUrl = (value) => {
            const raw = String(value || "").trim();
            if (!raw) return false;
            if (raw.startsWith("/uploads/")) return /^\/uploads\/[A-Za-z0-9._-]+$/.test(raw);
            try {
                return ["http:", "https:"].includes(new URL(raw).protocol);
            } catch {
                return false;
            }
        };

        const update = {};
        if (photos !== undefined) {
            if (!Array.isArray(photos) || photos.some((p) => !isSafeAssetUrl(p))) {
                return res.status(400).json({ success: false, message: "Photos must be an array of valid http(s) or upload URLs" });
            }
            if (photos.length) {
                update.$push = { ...(update.$push || {}), photos: { $each: photos.map((p) => String(p).trim()) } };
            }
        }
        if (materials !== undefined) {
            if (!Array.isArray(materials) || materials.some((m) => !m || typeof m !== "object" || !String(m.title || "").trim() || !isSafeAssetUrl(m.url))) {
                return res.status(400).json({ success: false, message: "Materials must be an array of items with title and valid URL" });
            }
            if (materials.length) {
                update.$push = {
                    ...(update.$push || {}),
                    materials: {
                        $each: materials.map((m) => ({
                            title: String(m.title).trim().slice(0, 200),
                            url: String(m.url).trim(),
                        })),
                    },
                };
            }
        }
        if (!update.$push) {
            return res.status(400).json({ success: false, message: "Provide photos or materials to add" });
        }

        const event = await Event.findByIdAndUpdate(id, update, { new: true });

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }

        return res.json({ success: true, message: "Event updated", data: event });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update event materials" });
    }
};

const notifyParticipants = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID" });
        }

        const event = await Event.findById(id);

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }

        let userIds = [];

        if (event.target_audience && event.target_audience.length > 0) {
            const cohortFilter = event.cohort ? { cohort: event.cohort } : {};
            const [startups, investors] = await Promise.all([
                event.target_audience.includes("STARTUP") ? Startup.find(cohortFilter).select("user") : [],
                event.target_audience.includes("INVESTOR") ? Investor.find(cohortFilter).select("user") : [],
            ]);
            userIds = [...startups.map((s) => s.user), ...investors.map((i) => i.user)];
        } else {
            const participants = await EventParticipant.find({ event: id }).select("user");
            userIds = participants.map((p) => p.user);
        }
        if (event.target_audience.includes("TRACE ADMIN")) {
            const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).distinct("_id");
            userIds = [...userIds, ...admins];
        }
        userIds = await User.find({
            _id: { $in: userIds },
            account_status: "APPROVED",
        }).distinct("_id");

        if (userIds.length === 0) {
            return res.status(404).json({ success: false, message: "No participants found to notify" });
        }

        await notifyUsers(userIds, {
            title: "New Event Scheduled",
            message: `${event.event_name} has been scheduled. Check the events page for details.`,
            notification_type: "EVENT",
            related_id: event._id,
        });

        await EventParticipant.updateMany({ event: id }, { notified: true });

        return res.json({ success: true, message: `Notified ${userIds.length} participant(s)` });
    } catch (error) {
        console.error("Failed to notify participants:", error);

        return res.status(500).json({ success: false, message: "Failed to notify participants" });
    }
};

module.exports = {
    createEvent,
    updateEvent,
    cancelEvent,
    completeEvent,
    getPublicEvents,
    getPublicEventById,
    getEvents,
    getEvent,
    getMyEvents,
    registerForEvent,
    addEventMaterials,
    notifyParticipants,
};
