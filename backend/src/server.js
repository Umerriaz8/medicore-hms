const express = require("express");
const cors = require("cors");

const app = express();

const allowedOrigins = [
  "https://medicore-hms-murex.vercel.app",
  "https://medicore-hms-git-main-umerriaz8.vercel.app",
  "https://medicore-89qp8arfk-umerriaz8.vercel.app",
  "http://localhost:5173",
];

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));