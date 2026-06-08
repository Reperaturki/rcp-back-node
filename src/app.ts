import express from 'express';
import cors from 'cors';
import { logger } from './config/logger';
import { ErrorHandler, errorHandler } from './errors/errorHandler';
import session from 'express-session';
import passport from './config/passport';
import { RedisStore } from 'connect-redis';
import { redisClient } from './config/redis';
import responseTime from 'response-time';
import { StatsD } from 'node-statsd';
import swaggerUi from 'swagger-ui-express';
import swaggerFile from './swagger/swagger_output.json';
import loadRoutes from './utils/loadRoutes';
import promBundle from 'express-prom-bundle';

const { SESSION_SECRET, NODE_ENV, DEV_FRONTEND_URL, PROD_FRONTEND_URL } = process.env;

const app = express();
const stats = new StatsD();

app.set('trust proxy', true);

app.use(
    cors({
        origin: NODE_ENV === 'development' ? DEV_FRONTEND_URL : PROD_FRONTEND_URL,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        credentials: true,
        preflightContinue: false,
        optionsSuccessStatus: 200,
    }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const metricsMiddleware = promBundle({
    includeMethod: true,
    includePath: true,
    includeStatusCode: true,

    metricsPath: '/metrics',

    promClient: {
        collectDefaultMetrics: {},
    },
});

app.use(metricsMiddleware);

app.use(
    session({
        store: new RedisStore({ client: redisClient }),
        secret: SESSION_SECRET! || 'supersecret',
        resave: true,
        rolling: true,
        name: 'rcp-sid',
        saveUninitialized: false,
        cookie: {
            secure: NODE_ENV === 'production',
            httpOnly: true,
            maxAge: 24 * 60 * 60 * 1000,
            sameSite: NODE_ENV === 'production' ? 'none' : 'lax',
            domain: NODE_ENV === 'production' ? '.reperaturki.pl' : undefined,
        },
    }),
);

app.use(passport.initialize());
app.use(passport.session());

app.use((req: any, res: any, next: any) => {
    console.log('[SESSION DEBUG]', req.session);
    console.log('[SESSION USER]', req.user);
    next();
});

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));

stats.socket.on('error', function (error) {
    logger.error(error.stack);
});

app.use(
    responseTime(function (req, res, time) {
        const stat = (req.method! + req?.url)
            .toLowerCase()
            .replace(/[:.]/g, '')
            .replace(/\//g, '_');
        logger.info(
            // @ts-expect-error
            `${req.method} | ${req.originalUrl} | ${time.toFixed(2)}ms`,
        );
        stats.timing(stat, time);
    }),
);

loadRoutes(app).then(() => {
    logger.info(`All routes loaded`);

    app.use(ErrorHandler.notFound);
    app.use(errorHandler);
});

export default app;
