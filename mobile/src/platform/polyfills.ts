import { Buffer } from "buffer";

const host = globalThis as { Buffer?: typeof Buffer };
host.Buffer ??= Buffer;
