/**
 * Server entry point - binds the Express app to the configured port.
 *
 * Kept separate from app.ts so tests can import the app without side effects
 * (no port binding, no console output during test runs).
 *
 * @author Krutik Raythatha
 */

import { app } from './app';
import { config } from './config';

app.listen(config.PORT, () => {
  console.log(`[server] Ecommerce store running on http://localhost:${config.PORT}`);
  console.log(`[server] Health check: http://localhost:${config.PORT}/health`);
});
