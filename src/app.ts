import express, { NextFunction } from "express";
import cors from "cors";
import fg from "fast-glob";
import { logger } from "./config/logger";
import { ErrorHandler, errorHandler } from "./errors/errorHandler";
import session from "express-session";
import passport from "./config/passport";
import { RedisStore } from "connect-redis";
import { redisClient } from "./config/redis";
import path from "path";
import responseTime, { ResponseTimeFunction } from "response-time";
import { StatsD } from "node-statsd";
import swaggerUi from "swagger-ui-express";
import swaggerFile from "./swagger/swagger_output.json";

const { SESSION_SECRET, NODE_ENV } = process.env;

const app = express();
const stats = new StatsD();

if (NODE_ENV !== "development") {
  app.set("trust_proxy", 1);
}

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 200,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    store: new RedisStore({ client: redisClient }),
    secret: SESSION_SECRET! || "supersecret",
    resave: true,
    rolling: true,
    name: "rcp-sid",
    saveUninitialized: false,
    cookie: {
      secure: NODE_ENV === "production", // http na localhost
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: "lax",
      domain: NODE_ENV === "production" ? ".reperaturki.pl" : undefined,
    },
  })
);


app.use(passport.initialize());
app.use(passport.session());

app.use((req: any, res: any, next: any) => {
  console.log("[SESSION DEBUG]", req.session);
  console.log("[SESSION USER]", req.user);
  next();
});

// app.use((req, res, next) => {
//   logger.http(`${req.method} ${req.path}${req.query} <- ${req.ip}`);
//   next();
// });

function toKebabCase(str: string): string {
  return str.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

// app.options("*", cors());

async function loadRoutes() {
  const routeFiles = await fg("dist/src/modules/**/routes.js");
  console.log(routeFiles);

  for (const file of routeFiles) {
    // const moduleRoutes = await import(`../${file}`);

    const moduleRoutes = await import(path.resolve(file));

    if (moduleRoutes.default) {
      try {
        let routePath = file
          .replace("dist/src/modules/", "")
          .replace("/routes.js", "");

        const router = moduleRoutes.default;

        if (!router.stack || router.stack.length === 0) return;

        routePath = toKebabCase(routePath);

        app.use(`/${routePath}`, router);

        // 🚀 Logowanie z pełnym rozbiciem metod HTTP
        router.stack.forEach((layer: any) => {
          if (layer.route) {
            const methods = Object.keys(layer.route.methods)
              .map((method) => `[${method.toUpperCase()}]`)
              .join(", ");
            const fullPath = path
              .join("/", routePath, layer.route.path)
              .replace(/\/$/, "");
            logger.info(`Registering ${methods} ${fullPath}`);
          }
        });
      } catch (e) {
        console.log(e);
      }
    }
  }
}

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerFile));

stats.socket.on("error", function (error) {
  logger.error(error.stack);
});

app.use(
  responseTime(function (req, res, time) {
    const stat = (req.method! + req?.url)
      .toLowerCase()
      .replace(/[:.]/g, "")
      .replace(/\//g, "_");
    logger.info(
      // @ts-expect-error
      `${req.method} | ${req.originalUrl} | ${time.toFixed(2)}ms`
    );
    stats.timing(stat, time);
  })
);

loadRoutes().then(() => {
  logger.info(`All routes loaded`);

  app.use(ErrorHandler.notFound);
  app.use(errorHandler);
});

export default app;
