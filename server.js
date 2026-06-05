import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();
import apiRoutes from "./routes/api.js";
import authRoutes from "./routes/auth.js";

const app = express();
app.use(express.json());
app.use(cors());
app.use("/api", apiRoutes);
app.use("/api/auth", authRoutes);

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('Could not connect to MongoDB', err));

// app.use('/', );

app.listen(5000, () => {
    console.log("Server is running on port 5000");
});

