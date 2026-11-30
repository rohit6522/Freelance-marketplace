import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { sanitizeBody } from "./middleware/sanitize.js";
import authRoutes from "./routes/auth.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import gigRoutes from "./routes/gig.routes.js";
import freelancerRoutes from "./routes/freelancer.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import portfolioRoutes from "./routes/portfolio.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import favoriteRoutes from "./routes/favorite.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import compression from "compression";
import publicRoutes from "./routes/public.routes.js";
import { getRobots, getSitemap, getSeoMetadata, renderSpaWithSeo } from "./controllers/seo.controller.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Behind a proxy (Render, Heroku, nginx) set TRUST_PROXY=1 so rate limits and secure cookies see the real client
if (env.trustProxy) app.set("trust proxy", env.trustProxy);

app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"],
        "script-src": [
          "'self'",
          "'unsafe-inline'",
          "https://apis.google.com",
          "https://*.firebaseapp.com",
          "https://*.googleapis.com",
          "https://www.gstatic.com",
          "https://checkout.razorpay.com",
          "https://*.razorpay.com",
        ],
        "frame-src": [
          "'self'",
          "https://gigcraft-marketplace.firebaseapp.com",
          "https://*.firebaseapp.com",
          "https://accounts.google.com",
          "https://github.com",
          "https://api.razorpay.com",
          "https://checkout.razorpay.com",
          "https://*.razorpay.com",
        ],
        "img-src": [
          "'self'",
          "data:",
          "https://res.cloudinary.com",
          "https://placehold.co",
          "https://lh3.googleusercontent.com",
          "https://*.googleusercontent.com",
          "https://avatars.githubusercontent.com",
          "https://*.githubusercontent.com",
          "https://*.razorpay.com",
          "https://checkout.razorpay.com",
        ],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
        "upgrade-insecure-requests": env.nodeEnv === "production" ? [] : null,
        "connect-src": [
          "'self'",
          env.clientWsUrl,
          "https://*.googleapis.com",
          "https://identitytoolkit.googleapis.com",
          "https://securetoken.googleapis.com",
          "https://*.firebaseio.com",
          "https://api.razorpay.com",
          "https://lumberjack.razorpay.com",
          "https://*.razorpay.com",
        ],
      },
    },
  })
);
app.use(compression()); // gzip responses (the JS bundle shrinks to roughly a third)


app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeBody);
app.use(cookieParser());
if (env.nodeEnv === "development") app.use(morgan("dev"));

app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: env.apiRateLimit, standardHeaders: true, legacyHeaders: false }));

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "GigCraft API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/gigs", gigRoutes);
app.use("/api/freelancers", freelancerRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/portfolio", portfolioRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/public", publicRoutes);
app.get("/api/public/seo", getSeoMetadata);

// Public SEO entrypoints for web crawlers & search engines
app.get("/robots.txt", getRobots);
app.get("/sitemap.xml", getSitemap);

// Single-service deployment: Express serves built React app with dynamic SEO link previews
if (env.serveClient) {
  const dist = path.resolve(__dirname, "../../client/dist");
  // Vite puts a content hash in every file name under /assets, so these can be cached for a year.
  // fallthrough:false makes a missing file a real 404 (never the index.html page, which would break script loading).
  app.use("/assets", express.static(path.join(dist, "assets"), { maxAge: "1y", immutable: true, fallthrough: false }));
  app.use(express.static(dist, { index: false }));
  app.get(/^\/(?!api\/).*/, (req, res) => renderSpaWithSeo(req, res, dist));
}

// const api = axios.create({
//   baseURL: import.meta.env.VITE_API_URL || "/api",
//   withCredentials: true, // httpOnly auth cookie
// });

app.use(notFound);
app.use(errorHandler);

export default app;