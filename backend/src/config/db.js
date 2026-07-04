import mongoose from "mongoose";
import config from "./config.js";


export default async function connectDB() {
    try {

        await mongoose.connect(config.MONGO_URI);
        console.log("Mongodb has been connected Successfully!");

    } catch (error) {

        console.error(`Database connection error: ${error.message}`);
        process.exit(1);

    }
}
