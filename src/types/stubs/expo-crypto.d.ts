declare module 'expo-crypto' { export enum CryptoDigestAlgorithm { SHA256 = 'SHA-256' } export function digestStringAsync(a: CryptoDigestAlgorithm, s: string): Promise<string>; }
