export interface msOptions {
    lang?: 'tr' | 'en';
    short?: boolean;
    largest?: number;
    units?: string[];
    accurateYear?: boolean;
}

export interface genPasswordOptions {
    length?: number;
    numbers?: boolean;
    lowercase?: boolean;
    uppercase?: boolean;
    symbols?: boolean | string;
    excludeSimilarCharacters?: boolean;
    allLowercase?: boolean;
    allUppercase?: boolean;
}

export interface genCodeOptions {
    length?: number;
    range?: number;
    numbers?: boolean;
    lowercase?: boolean;
    uppercase?: boolean;
    excludeSimilarCharacters?: boolean;
    symbol?: string;
    allLowercase?: boolean;
    allUppercase?: boolean;
}

export type AntiCrashErrorSource = 'uncaughtException' | 'unhandledRejection' | 'uncaughtExceptionMonitor' | 'warning';

export interface AntiCrashOptions {
    url?: string;
    onError?: (error: unknown, source: AntiCrashErrorSource) => void | Promise<void>;
}

export interface AntiCrashStartOptions {
    warn?: boolean;
}

export interface TdkResult {
    onay: boolean;
    not: string | null;
    kelime: string;
    ilkHarf: string;
    sonHarf: string;
    lisan: string | null;
}

export interface ModuleAnalysisResult {
    usedModules: string[];
    hiddenModules: string[];
    unusedModules: string[];
    hiddenUnusedModules: string[];
}

export interface ConsoleModuleAnalysisResult {
    usedModules: string;
    hiddenModules: string;
    unusedModules: string;
    hiddenUnusedModules: string;
}

export type DiscordTimestampStyle = 't' | 'T' | 'd' | 'D' | 'f' | 'F' | 'R';

export interface RetryOptions {
    attempts?: number;
    delay?: number | string;
    backoff?: number;
}

export interface SplitMessageOptions {
    maxLength?: number;
    char?: string;
}

export interface ProgressBarOptions {
    length?: number;
    filledChar?: string;
    emptyChar?: string;
    showPercentage?: boolean;
}

export interface WeightedItem<T> {
    item: T;
    weight: number;
}

export interface PaginateResult<T> {
    items: T[];
    page: number;
    perPage: number;
    totalItems: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

export interface RgbColor {
    r: number;
    g: number;
    b: number;
}

export interface MaskOptions {
    start?: number;
    end?: number;
    char?: string;
    email?: boolean;
}

export interface SimilarityOptions {
    caseSensitive?: boolean;
}

export interface LoadEnvOptions {
    override?: boolean;
}

export interface RateLimiterOptions {
    maxKeys?: number;
}

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetIn: number;
    limit: number;
}

export interface DebouncedFunction<T extends (...args: any[]) => any> {
    (...args: Parameters<T>): void;
    cancel: () => void;
}

export const version: string;

export function calculate(value: number, value2: number): number;
export function random(min: number, max: number): number;
export function shortNumber(value: number, locale?: string): string;
export function mcmotd(ip: string): string;
export function formatNumber(value: number): string;
export function timestamp(value?: Date | number): number;
export function timestamp(value: Date | number, style: DiscordTimestampStyle): string;
export function ms(value: string | number, options?: msOptions): string | number | undefined;
export function tdk(kelime: string): Promise<TdkResult>;
export function generatePassword(options?: genPasswordOptions): string;
export function generateCode(options?: genCodeOptions): string;
export function analyzeModuleUsage(returns?: 'console' | 'json' | 'normal', projectRoot?: string): ModuleAnalysisResult | ConsoleModuleAnalysisResult;

export function wait(duration: number | string): Promise<void>;
export function retry<T>(fn: (attempt: number) => Promise<T> | T, options?: RetryOptions): Promise<T>;
export function withTimeout<T>(promise: Promise<T>, duration: number | string, message?: string): Promise<T>;
export function debounce<T extends (...args: any[]) => any>(fn: T, delay: number | string): DebouncedFunction<T>;
export function throttle<T extends (...args: any[]) => any>(fn: T, delay: number | string): (...args: Parameters<T>) => ReturnType<T> | undefined;
export function mapLimit<T, R>(items: T[], concurrency: number, fn: (item: T, index: number) => Promise<R> | R): Promise<R[]>;

export function slugify(text: string): string;
export function camelCase(text: string): string;
export function pascalCase(text: string): string;
export function snakeCase(text: string): string;
export function kebabCase(text: string): string;
export function similarity(a: string, b: string, options?: SimilarityOptions): number;
export function capitalize(text: string, locale?: string): string;
export function truncate(text: string, maxLength?: number, suffix?: string): string;
export function formatBytes(bytes: number, decimals?: number): string;
export function parseBytes(input: string | number): number;
export function splitMessage(text: string, options?: SplitMessageOptions): string[];
export function progressBar(current: number, total: number, options?: ProgressBarOptions): string;
export function chunk<T>(array: T[], size: number): T[][];
export function shuffle<T>(array: T[]): T[];
export function randomItem<T>(array: T[]): T;
export function weightedRandom<T>(items: WeightedItem<T>[]): T;
export function paginate<T>(array: T[], page?: number, perPage?: number): PaginateResult<T>;
export function sum(numbers: number[]): number;
export function average(numbers: number[]): number;
export function min(numbers: number[]): number;
export function max(numbers: number[]): number;
export function median(numbers: number[]): number;
export function round(value: number, decimals?: number): number;
export function get<T = unknown>(obj: Record<string, any> | any[], path: string | string[], fallback?: T): T;
export function set<T extends Record<string, any> | any[]>(obj: T, path: string | string[], value: unknown): T;
export function pick<T extends Record<string, any>, K extends keyof T>(obj: T, keys: K[]): Pick<T, K>;
export function omit<T extends Record<string, any>, K extends keyof T>(obj: T, keys: K[]): Omit<T, K>;
export function groupBy<T>(array: T[], keyOrFn: keyof T | ((item: T) => string | number)): Record<string, T[]>;
export function unique<T>(array: T[], keyOrFn?: keyof T | ((item: T) => unknown)): T[];
export function deepClone<T>(value: T): T;
export function deepMerge<T extends Record<string, any>>(target: T, ...sources: Record<string, any>[]): Record<string, any>;
export function clamp(value: number, min: number, max: number): number;
export function safeJsonParse<T = unknown>(str: string, fallback?: T): T;
export function parseEnv(content: string): Record<string, string>;
export function loadEnv(filePath?: string, options?: LoadEnvOptions): Record<string, string>;
export function hash(text: string | Uint8Array, algorithm?: string): string;
export function uuid(): string;
export function mask(text: string, visibleStart?: number | MaskOptions, visibleEnd?: number, maskChar?: string): string;
export function timeAgo(dateOrMs: Date | number, lang?: 'tr' | 'en'): string;
export function isEmail(str: string): boolean;
export function isUrl(str: string): boolean;
export function escapeHtml(str: string): string;
export function unescapeHtml(str: string): string;
export function stripHtml(str: string): string;
export function randomHex(): string;
export function hexToRgb(hex: string): RgbColor;
export function rgbToHex(r: number | RgbColor, g?: number, b?: number): string;

export class Cooldown {
    public defaultDuration: number;
    public constructor(defaultDuration?: number | string);
    public set(key: string, duration?: number | string): number;
    public has(key: string): boolean;
    public remaining(key: string): number;
    public delete(key: string): boolean;
    public clear(): void;
    public readonly size: number;
}

export class TTLCache<K = string, V = unknown> {
    public defaultTtl: number;
    public maxSize: number;
    public constructor(defaultTtl?: number | string, maxSize?: number);
    public set(key: K, value: V, ttl?: number | string): this;
    public get(key: K): V | undefined;
    public has(key: K): boolean;
    public delete(key: K): boolean;
    public clear(): void;
    public keys(): K[];
    public readonly size: number;
}

export class RateLimiter {
    public limit: number;
    public windowMs: number;
    public maxKeys: number;
    public constructor(limit: number, windowDuration: number | string, options?: RateLimiterOptions);
    public consume(key: string): RateLimitResult;
    public isLimited(key: string): boolean;
    public reset(key: string): boolean;
    public clear(): void;
    public readonly size: number;
}

export class AntiCrash {
    public constructor(options?: AntiCrashOptions | string | null);
    public setHide(hidden?: 'console' | 'webhook'): this;
    public setShow(show?: 'console' | 'webhook'): this;
    public start(options?: AntiCrashStartOptions): this;
    public stop(): this;
}