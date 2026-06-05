import mongoose from "mongoose";

const inventoryLogSchema = new mongoose.Schema(
    {
        productId: {
            type: String,
            required: true
        },

        productName: {
            type: String,
            required: true
        },

        product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
},

        action: {
            type: String,
            enum: [
                "IN",
                "OUT",
                "ADJUSTMENT"
            ],
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        previousStock: {
            type: Number,
            required: true
        },

        newStock: {
            type: Number,
            required: true
        },

        source: {
            type: String,
            enum: [
                "BILLING",
                "PURCHASE",
                "MANUAL_UPDATE",
                "SYSTEM"
            ],
            required: true
        },

        remarks: {
            type: String,
            default: ""
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

export default mongoose.model(
    "InventoryLog",
    inventoryLogSchema
);