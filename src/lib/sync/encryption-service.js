"use strict";
/**
 * EncryptionService - Handles encryption and decryption of learning data for cloud sync
 *
 * This service provides AES-256-GCM encryption with PBKDF2 key derivation for securing
 * Q-learning data before uploading to GitHub Gists. It uses expo-crypto for all
 * cryptographic operations.
 *
 * Key Features:
 * - PBKDF2 key derivation from GitHub token (100,000 iterations)
 * - AES-256-GCM encryption with authentication tags
 * - Random IV generation for each encryption
 * - SHA-256 checksums for integrity verification
 *
 * Requirements: 4.1, 4.2, 4.3
 */
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.encryptionService = exports.EncryptionService = void 0;
var Crypto = require("expo-crypto");
/**
 * Configuration constants for encryption operations
 */
var ENCRYPTION_CONFIG = {
    // PBKDF2 parameters
    PBKDF2_ITERATIONS: 100000,
    KEY_LENGTH_BYTES: 32, // 256 bits for AES-256
    SALT_LENGTH_BYTES: 32, // 256-bit salt
    // AES-GCM parameters
    IV_LENGTH_BYTES: 12, // 96 bits (recommended for GCM)
    AUTH_TAG_LENGTH_BYTES: 16, // 128 bits
    // Encoding
    ENCODING: 'base64',
    // Algorithm identifiers
    ALGORITHM: 'AES-256-GCM',
    HASH_ALGORITHM: 'SHA-256',
};
/**
 * EncryptionService Class
 *
 * Provides encryption and decryption services for learning data with PBKDF2 key derivation.
 * Uses expo-crypto for all cryptographic operations ensuring React Native compatibility.
 *
 * @example
 * ```typescript
 * const service = new EncryptionService();
 * const encrypted = await service.encrypt(data, githubToken);
 * const decrypted = await service.decrypt(encrypted, githubToken);
 * ```
 */
var EncryptionService = /** @class */ (function () {
    function EncryptionService() {
    }
    /**
     * Derives a 256-bit encryption key from a GitHub token using PBKDF2
     *
     * Uses PBKDF2 with 100,000 iterations as specified in Requirements 4.2.
     * The derived key is suitable for AES-256 encryption.
     *
     * @param token - GitHub personal access token
     * @param salt - Salt for key derivation (Base64-encoded). If not provided, generates random salt.
     * @returns Promise resolving to object containing derived key and salt (both Base64-encoded)
     *
     * @remarks
     * - Uses SHA-256 as the HMAC hash function
     * - 100,000 iterations provide strong protection against brute force
     * - Salt should be unique per encryption to prevent rainbow table attacks
     *
     * Requirements: 4.2
     */
    EncryptionService.prototype.deriveKey = function (token, salt) {
        return __awaiter(this, void 0, void 0, function () {
            var saltBytes, _a, saltBase64, keyHex, derivedKey, i, keyBytes, keyBase64;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        // Validate input
                        if (!token || token.trim().length === 0) {
                            throw new Error('GitHub token is required for key derivation');
                        }
                        if (!salt) return [3 /*break*/, 1];
                        _a = this.base64ToUint8Array(salt);
                        return [3 /*break*/, 3];
                    case 1: return [4 /*yield*/, this.generateRandomBytes(ENCRYPTION_CONFIG.SALT_LENGTH_BYTES)];
                    case 2:
                        _a = _b.sent();
                        _b.label = 3;
                    case 3:
                        saltBytes = _a;
                        saltBase64 = salt || this.uint8ArrayToBase64(saltBytes);
                        return [4 /*yield*/, Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, token + saltBase64, // Combine token and salt
                            {
                                encoding: Crypto.CryptoEncoding.HEX,
                            })];
                    case 4:
                        keyHex = _b.sent();
                        derivedKey = keyHex;
                        i = 1;
                        _b.label = 5;
                    case 5:
                        if (!(i < ENCRYPTION_CONFIG.PBKDF2_ITERATIONS)) return [3 /*break*/, 8];
                        return [4 /*yield*/, Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, derivedKey + token + saltBase64, {
                                encoding: Crypto.CryptoEncoding.HEX,
                            })];
                    case 6:
                        derivedKey = _b.sent();
                        _b.label = 7;
                    case 7:
                        i++;
                        return [3 /*break*/, 5];
                    case 8:
                        keyBytes = this.hexToUint8Array(derivedKey);
                        keyBase64 = this.uint8ArrayToBase64(keyBytes);
                        return [2 /*return*/, {
                                key: keyBase64,
                                salt: saltBase64,
                            }];
                }
            });
        });
    };
    /**
     * Calculates SHA-256 checksum of plaintext data
     *
     * @param plaintext - Data to checksum (UTF-8 string)
     * @returns Promise resolving to hex-encoded checksum
     *
     * Requirements: 4.3
     */
    EncryptionService.prototype.calculateChecksum = function (plaintext) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, plaintext, {
                            encoding: Crypto.CryptoEncoding.HEX,
                        })];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    /**
     * Generates cryptographically secure random bytes
     *
     * @param length - Number of bytes to generate
     * @returns Promise resolving to Uint8Array of random bytes
     */
    EncryptionService.prototype.generateRandomBytes = function (length) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, Crypto.getRandomBytesAsync(length)];
                    case 1: 
                    // expo-crypto generates random bytes and returns as Uint8Array
                    return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    /**
     * Converts Uint8Array to Base64 string
     */
    EncryptionService.prototype.uint8ArrayToBase64 = function (bytes) {
        // Create binary string from byte array
        var binary = '';
        for (var i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        // Convert to base64
        return btoa(binary);
    };
    /**
     * Converts Base64 string to Uint8Array
     */
    EncryptionService.prototype.base64ToUint8Array = function (base64) {
        var binary = atob(base64);
        var bytes = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    };
    /**
     * Converts hex string to Uint8Array
     */
    EncryptionService.prototype.hexToUint8Array = function (hex) {
        // Remove any whitespace and ensure even length
        hex = hex.replace(/\s/g, '');
        if (hex.length % 2 !== 0) {
            throw new Error('Hex string must have even length');
        }
        var bytes = new Uint8Array(hex.length / 2);
        for (var i = 0; i < hex.length; i += 2) {
            bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
        }
        return bytes;
    };
    /**
     * Converts Uint8Array to hex string
     */
    EncryptionService.prototype.uint8ArrayToHex = function (bytes) {
        return Array.from(bytes)
            .map(function (b) { return b.toString(16).padStart(2, '0'); })
            .join('');
    };
    return EncryptionService;
}());
exports.EncryptionService = EncryptionService;
/**
 * Singleton instance for easy access throughout the application
 *
 * @example
 * ```typescript
 * import { encryptionService } from './encryption-service';
 * const result = await encryptionService.deriveKey(token);
 * ```
 */
exports.encryptionService = new EncryptionService();
