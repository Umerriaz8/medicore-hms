const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
require("dotenv").config();

const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const patientRoutes = require("./routes/patientRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const encounterRoutes = require("./routes/encounterRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const bedRoutes = require("./routes/bedRoutes");
const admissionRoutes = require("./routes/admissionRoutes");

const app = express();
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use(helmet());
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5175",
];

const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use(express.json({ limit: "1mb" }));
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: "draft-8", legacyHeaders: false }));

app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS db_ok");
    res.json({ status: "ok", db: rows[0].db_ok === 1 });
  } catch (err) {
    console.error("DB health error:", err.code, err.message);
    res.status(500).json({ status: "error", message: "Database unreachable" });
  }
});

const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/auth", authRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/roles", roleRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/patients", patientRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/doctors", doctorRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/appointments", appointmentRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/encounters", encounterRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/invoices", invoiceRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/departments", departmentRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/payments", paymentRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/beds", bedRoutes);
const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use("/api/admissions", admissionRoutes);

const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use((req, res) => {
  res.status(404).json({ status: "error", message: "Route not found" });
});

const cors = require("cors");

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
app.options("*", cors(corsOptions));

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ status: "error", message: "Internal server error" });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`HMS API running on http://localhost:${port}`));


