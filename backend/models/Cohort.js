const mongoose = require("mongoose");

const cohortSchema = new mongoose.Schema(
    {
        cohort_name: {
            type: String,
            required: true,
        },

        year: {
            type: Number,
            required: true,
        },

        description: String,
        start_date: Date,
        end_date: Date,
        
        status: {
            type: String,
            enum: ["UPCOMING", "ACTIVE", "COMPLETED"],
            default: "UPCOMING",
        },

        startups: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Startup",
        },
    ],

    investors: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Investor",
    },
   ],
 },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Cohort", cohortSchema);