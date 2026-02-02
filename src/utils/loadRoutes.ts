import path from 'path';
import fg from 'fast-glob';
import { logger } from '../config/logger';
import { toKebabCase } from './stringUtils';
import { Express } from 'express';

export default async function loadRoutes(app: Express) {
  const { NODE_ENV } = process.env;
  const routeFilesPath =
    NODE_ENV === 'development'
      ? 'src/modules/**/routes.ts'
      : 'dist/src/modules/**/routes.js';
  const routeFiles = await fg(routeFilesPath);

  const modulesRoot =
    NODE_ENV === 'development' ? 'src/modules/' : 'dist/src/modules/';

  logger.info(NODE_ENV === 'development' ? 'DEV 🔥' : 'PROD 🚀');

  for (const file of routeFiles) {
    const moduleRoutes = await import(path.resolve(file));

    if (moduleRoutes.default) {
      try {
        logger.warn(`Loading route from: ${file}`);

        let routePath = file
          .replace(modulesRoot, '')
          .replace('/routes.ts', '')
          .replace('/routes.js', '');

        const router = moduleRoutes.default;

        if (!router.stack || router.stack.length === 0) continue;

        routePath = toKebabCase(routePath);

        app.use(`/${routePath}`, router);

        router.stack.forEach((layer: any) => {
          if (layer.route) {
            const methods = Object.keys(layer.route.methods)
              .map((method) => `[${method.toUpperCase()}]`)
              .join(', ');
            const fullPath = path
              .join('/', routePath, layer.route.path)
              .replace(/\/$/, '');
            logger.info(`Registering ${methods} ${fullPath}`);
          }
        });
      } catch (e) {
        logger.error('Error loading route:', e);
      }
    }
  }
}
