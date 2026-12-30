const express = require ("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const {
    createCohort,
    getCohorts,
    getCohort,
    updateCohort,
    addStartupToCohort,
    addInvestorToCohort,
    getPendingApplications,
    getCohortApplications,
    getCohortInvestors,
    updateCohortInvestor,
    requestApplicationInformation,
    approveUser,
    rejectUser,
    setUserStatus,
    getAdmins,
    createAdminAccount,
    getDashboardStats,
    getReports,
    getAdminActivity,
} = require("../Controllers/adminController");
const {
    getEvaluations,
    getEvaluation,
    saveEvaluation,
    requestAdditionalInformation,
    getAllPitches,
    reviewPitch,
} = require("../Controllers/startupProgrammeController");

const router = express.Router();

router.use(authenticate);
router.use(requireApproved);
router.use(authorizeRole("TRACE ADMIN"));

router.get("/admins", getAdmins);
router.post("/admins", createAdminAccount);
router.get("/dashboard", getDashboardStats);
router.get("/reports", getReports);
router.get("/activity", getAdminActivity);
router.get("/evaluations", getEvaluations);
router.get("/startups/:startupId/evaluation", getEvaluation);
router.put("/startups/:startupId/evaluation", saveEvaluation);
router.post("/startups/:startupId/request-information", requestAdditionalInformation);
router.get("/pitches", getAllPitches);
router.put("/pitches/:id/review", reviewPitch);
router.post("/cohorts", createCohort);
router.get("/cohorts", getCohorts);
router.get("/cohorts/:id", getCohort);
router.put("/cohorts/:id", updateCohort);
router.post("/cohorts/:id/startups/:startupId", addStartupToCohort);
router.post("/cohorts/:id/investors/:investorId", addInvestorToCohort);
router.get("/applications",getPendingApplications);
router.get("/cohort-applications", getCohortApplications);
router.get("/cohort-investors", getCohortInvestors);
router.put("/cohort-investors/:id", updateCohortInvestor);
router.post("/applications/:id/request-information", requestApplicationInformation);
router.put("/applications/:id/approve",approveUser);
router.put("/applications/:id/reject",rejectUser);
router.put("/users/:id/status", setUserStatus);

module.exports = router;

