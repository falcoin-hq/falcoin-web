/*
 * zod for the whole app, configured before any schema exists: its JIT
 * compiler calls new Function, which the Content Security Policy blocks and
 * reports. Import z from here, never from "zod".
 */
import { z } from "zod";

z.config({ jitless: true });

export { z };
