const db = require("./db");
const express = require("express");
const cors = require("cors");
const { evaluate } = require("./rules");

const app = express();
app.use(cors());
app.use(express.json());

// In-memory history storage
const history = {
    printer: [],
    cnc: [],
    compressor: []
};

// Rule evaluation
app.post("/evaluate", (req, res) => {
    const { machineId, sensorType, value } = req.body;

    if (!machineId || !sensorType || value === undefined) {
        return res.status(400).json({ error: "Invalid data" });
    }

    const status = evaluate(sensorType, value);

    const query = `
        INSERT INTO sensor_data (machine_id, sensor_type, value)
        VALUES (?, ?, ?)
    `;

    db.query(query, [machineId, sensorType, value], (err) => {
        if (err) {
            console.error("Database insert error:", err);
        }
    });

    if (status === "Critical") {
        console.log("🚨 ALERT:", machineId, "is CRITICAL");
    }

    res.json({ status });
});

// 🔥 HISTORY ENDPOINT (THIS WAS MISSING)
app.get("/history/:machineId", (req, res) => {
    const machineId = req.params.machineId;

    const query = `
        SELECT value, timestamp 
        FROM sensor_data 
        WHERE machine_id = ?
        ORDER BY timestamp DESC
        LIMIT 10
    `;

    db.query(query, [machineId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err });
        }

        const formatted = results.reverse().map(row => ({
            time: new Date(row.timestamp).toLocaleTimeString(),
            value: row.value
        }));

        res.json(formatted);
    });
});
app.listen(3000, () => {
    console.log("✅ Backend running on port 3000");
});