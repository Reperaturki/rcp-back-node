"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const fast_glob_1 = __importDefault(require("fast-glob"));
const logger_1 = require("./config/logger");
const errorHandler_1 = require("./errors/errorHandler");
const express_session_1 = __importDefault(require("express-session"));
const passport_1 = __importDefault(require("./config/passport"));
const connect_redis_1 = require("connect-redis");
const redis_1 = require("./config/redis");
const path_1 = __importDefault(require("path"));
const response_time_1 = __importDefault(require("response-time"));
const node_statsd_1 = require("node-statsd");
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const swagger_output_json_1 = __importDefault(require("./swagger/swagger_output.json"));
const { SESSION_SECRET, NODE_ENV } = process.env;
const app = (0, express_1.default)();
const stats = new node_statsd_1.StatsD();
if (NODE_ENV !== "development") {
    app.set("trust_proxy", 1);
}
app.use((0, cors_1.default)({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 200,
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, express_session_1.default)({
    store: new connect_redis_1.RedisStore({ client: redis_1.redisClient }),
    secret: SESSION_SECRET || "supersecret",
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
}));
app.use(passport_1.default.initialize());
app.use(passport_1.default.session());
app.use((req, res, next) => {
    console.log("[SESSION DEBUG]", req.session);
    console.log("[SESSION USER]", req.user);
    next();
});
// app.use((req, res, next) => {
//   logger.http(`${req.method} ${req.path}${req.query} <- ${req.ip}`);
//   next();
// });
function toKebabCase(str) {
    return str.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}
// app.options("*", cors());
function loadRoutes() {
    return __awaiter(this, void 0, void 0, function* () {
        const routeFiles = yield (0, fast_glob_1.default)("dist/src/modules/**/routes.js");
        console.log(routeFiles);
        for (const file of routeFiles) {
            // const moduleRoutes = await import(`../${file}`);
            const moduleRoutes = yield Promise.resolve(`${path_1.default.resolve(file)}`).then(s => __importStar(require(s)));
            if (moduleRoutes.default) {
                try {
                    let routePath = file
                        .replace("dist/src/modules/", "")
                        .replace("/routes.js", "");
                    const router = moduleRoutes.default;
                    if (!router.stack || router.stack.length === 0)
                        return;
                    routePath = toKebabCase(routePath);
                    app.use(`/${routePath}`, router);
                    // 🚀 Logowanie z pełnym rozbiciem metod HTTP
                    router.stack.forEach((layer) => {
                        if (layer.route) {
                            const methods = Object.keys(layer.route.methods)
                                .map((method) => `[${method.toUpperCase()}]`)
                                .join(", ");
                            const fullPath = path_1.default
                                .join("/", routePath, layer.route.path)
                                .replace(/\/$/, "");
                            logger_1.logger.info(`Registering ${methods} ${fullPath}`);
                        }
                    });
                }
                catch (e) {
                    console.log(e);
                }
            }
        }
    });
}
app.use("/docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_output_json_1.default));
stats.socket.on("error", function (error) {
    logger_1.logger.error(error.stack);
});
app.use((0, response_time_1.default)(function (req, res, time) {
    const stat = (req.method + (req === null || req === void 0 ? void 0 : req.url))
        .toLowerCase()
        .replace(/[:.]/g, "")
        .replace(/\//g, "_");
    logger_1.logger.info(
    // @ts-expect-error
    `${req.method} | ${req.originalUrl} | ${time.toFixed(2)}ms`);
    stats.timing(stat, time);
}));
loadRoutes().then(() => {
    logger_1.logger.info(`All routes loaded`);
    app.use(errorHandler_1.ErrorHandler.notFound);
    app.use(errorHandler_1.errorHandler);
});
exports.default = app;
