import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import config from "./config/config.js";
import authRoutes from "./routes/auth.routes.js";
import storeRoutes from "./routes/store.routes.js";
import categoryRoutes from "../src/routes/category.routes.js"
import productRoutes from "../src/routes/product.routes.js"
import inventoryRoutes from "../src/routes/inventory.routes.js"
import customerRoutes from "../src/routes/customer.routes.js"
import saleRoutes from "../src/routes/sale.routes.js"
import dashboardRoutes from "../src/routes/dashboard.routes.js"
import reportsRoutes from "../src/routes/reports.routes.js"
import settingsRoutes from "../src/routes/settings.routes.js"
import notificationRoutes from "../src/routes/notification.routes.js"
import connectDB from "../src/config/db.js";

const app = express();

// connect the db 
connectDB()

// Trust the first proxy hop (nginx, load balancer, etc.) in front of this
// server. Without this, req.ip always resolves to the proxy's IP address,
// not the real client's — which silently breaks per-IP rate limiting
// (every request looks like it comes from the same "client") and makes
// Session.ip / audit logs useless. `true` trusts X-Forwarded-For from any
// upstream proxy; if you know the exact proxy count/IP in production,
// consider a more specific value (e.g. 1, or the proxy's IP) instead of `true`.
app.set("trust proxy", true);

// credentials: true is required so the httpOnly refresh cookie is actually
// sent/received cross-origin (frontend on a different port/domain during
// dev) — matches the frontend Axios instance's withCredentials: true.
app.use(
  cors({
    origin: config.CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/product", productRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/sale", saleRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/notification", notificationRoutes);

app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));

// Generic error handler — catches anything that slips past a controller's
// own try/catch (e.g. a thrown error in a middleware).
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error", error: err.message });
});


export default app;