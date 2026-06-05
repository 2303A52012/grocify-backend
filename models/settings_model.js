import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
    {
        shopName: {
            type: String,
            required: true
        },

        ownerName: {
            type: String,
            required: true
        },

        phone: {
            type: String,
            required: true
        },

        email: {
            type: String,
            default: ""
        },

        address: {
            type: String,
            required: true
        },

        gstNumber: {
            type: String,
            default: ""
        },

        currency: {
            type: String,
            default: "₹"
        },

        lowStockAlertLimit: {
            type: Number,
            default: 5
        }
    },
    {
        timestamps: true
    }
);

export default mongoose.model(
    "Settings",
    settingsSchema
);