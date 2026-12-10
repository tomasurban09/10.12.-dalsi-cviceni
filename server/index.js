
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./db/database.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        name: "NEXORA",
        message: "Backend a databáze fungují!",
        status: "online"
    });
});

app.get("/api/status", (req, res) => {
    const tables = db.prepare(`
        SELECT name FROM sqlite_master
        WHERE type = 'table'
    `).all();

    res.json({
        status: "success",
        database: "connected",
        tables
    });
});

app.listen(PORT, () => {
    console.log(`NEXORA běží na http://localhost:${PORT}`);
});
