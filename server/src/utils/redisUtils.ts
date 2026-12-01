// import redis from '../config/redis';
// import { logger } from '../config/logger';



// const setCache = async (key: string, value: unknown, ttl?: number) => {
//     try {
//         const serializedValue = JSON.stringify(value);
//         if (ttl) {
//             await redis.setex(key, ttl, serializedValue);
//         } else {
//             await redis.set(key, serializedValue);
//         }

//         logger.info(`Redis SET: ${key}`);
//     } catch (error) {
//         logger.error(`Redis SET Error: ${error}`);
//     }
// };

// const getCache = async <T>(key: string): Promise<T | null> => {
//     try {
//         const data = await redis.get(key);
//         if (!data) return null;

//         logger.info(`Redis GET: ${key}`);
//         return JSON.parse(data) as T;
//     } catch (error) {
//         logger.error(`Redis GET Error: ${error}`);
//         return null;
//     }
// };

// const delCache = async (key: string) => {
//     try {
//         await redis.del(key);
//         logger.info(`Redis DEL: ${key}`);
//     } catch (error) {
//         logger.error(`Redis DEL Error: ${error}`);
//     }
// };

// const delCacheByPattern = async (pattern: string) => {
//     try {
//         const keys = await redis.keys(pattern);
//         if(keys.length){
//             await redis.del(...keys);
//         }
//         logger.info(`Redis DEL PATTERN: ${pattern}`);
//     } catch (error) {
//         logger.error(`Redis DEL PATTERN Error: ${error}`);
//     }
// }

// //TODO: Add error handling and logging for Redis operations

// export { setCache, getCache, delCache, delCacheByPattern };

// =======================================================================



import redis from "../config/redis";
import { logger } from "../config/logger";

const DEFAULT_CACHE_TTL = 300;
const SCAN_BATCH_SIZE = 100;

const setCache = async (
    key: string,
    value: unknown,
    ttl: number = DEFAULT_CACHE_TTL
): Promise<void> => {
    try {
        if (redis.status !== "ready") return;

        const serializedValue = JSON.stringify(value);

        if (serializedValue === undefined) return;

        await redis.setex(
            key,
            ttl,
            serializedValue
        );

        logger.debug("Redis cache write");
    } catch (error) {
        logger.warn("Redis SET failed", {
            message:
                error instanceof Error
                    ? error.message
                    : String(error),
        });
    }
};

const getCache = async <T>(
    key: string
): Promise<T | null> => {
    try {
        if (redis.status !== "ready") return null;

        const data = await redis.get(key);

        if (data === null) {
            logger.debug("Redis cache miss");
            return null;
        }

        const parsedData = JSON.parse(data) as T;

        logger.debug("Redis cache hit");

        return parsedData;
    } catch (error) {
        logger.warn("Redis GET failed", {
            message:
                error instanceof Error
                    ? error.message
                    : String(error),
        });

        return null;
    }
};

const delCache = async (
    key: string
): Promise<void> => {
    try {
        if (redis.status !== "ready") return;

        await redis.del(key);

        logger.debug("Redis cache invalidated");
    } catch (error) {
        logger.warn("Redis DEL failed", {
            message:
                error instanceof Error
                    ? error.message
                    : String(error),
        });
    }
};

const delCacheByPattern = async (
    pattern: string
): Promise<void> => {
    try {
        if (redis.status !== "ready") return;

        let cursor = "0";

        do {
            const [nextCursor, keys] = await redis.scan(
                cursor,
                "MATCH",
                pattern,
                "COUNT",
                SCAN_BATCH_SIZE
            );

            cursor = nextCursor;

            // Delete matching keys in bounded batches
            for (
                let i = 0;
                i < keys.length;
                i += SCAN_BATCH_SIZE
            ) {
                const batch = keys.slice(
                    i,
                    i + SCAN_BATCH_SIZE
                );

                if (batch.length > 0) {
                    await redis.unlink(...batch);
                }
            }
        } while (cursor !== "0");

        logger.debug("Redis pattern invalidation completed");
    } catch (error) {
        logger.warn("Redis pattern invalidation failed", {
            message:
                error instanceof Error
                    ? error.message
                    : String(error),
        });
    }
};

export {
    setCache,
    getCache,
    delCache,
    delCacheByPattern,
};


