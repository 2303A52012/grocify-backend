import Counter from "../models/counter_model.js";

const generateBillNumber = async () => {

    const counter = await Counter.findByIdAndUpdate(
        "billCounter",
        { $inc: { currentValue: 1 } },
        {
            new: true,
            upsert: true
        }
    );

    return `BILL-${String(counter.currentValue).padStart(6, "0")}`;

};

export default generateBillNumber;