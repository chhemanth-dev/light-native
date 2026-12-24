"use strict";
/**
 * Tests for EncryptionService
 *
 * These tests verify the basic structure and key derivation functionality
 * of the EncryptionService class.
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
var encryption_service_1 = require("../encryption-service");
describe('EncryptionService', function () {
    var service;
    beforeEach(function () {
        service = new encryption_service_1.EncryptionService();
    });
    describe('deriveKey', function () {
        it('should derive a key from a GitHub token', function () { return __awaiter(void 0, void 0, void 0, function () {
            var token, result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        token = 'ghp_test_token_1234567890';
                        return [4 /*yield*/, service.deriveKey(token)];
                    case 1:
                        result = _a.sent();
                        expect(result).toBeDefined();
                        expect(result.key).toBeDefined();
                        expect(result.salt).toBeDefined();
                        expect(typeof result.key).toBe('string');
                        expect(typeof result.salt).toBe('string');
                        return [2 /*return*/];
                }
            });
        }); });
        it('should generate different keys for different tokens', function () { return __awaiter(void 0, void 0, void 0, function () {
            var token1, token2, result1, result2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        token1 = 'ghp_test_token_1111111111';
                        token2 = 'ghp_test_token_2222222222';
                        return [4 /*yield*/, service.deriveKey(token1)];
                    case 1:
                        result1 = _a.sent();
                        return [4 /*yield*/, service.deriveKey(token2)];
                    case 2:
                        result2 = _a.sent();
                        expect(result1.key).not.toBe(result2.key);
                        return [2 /*return*/];
                }
            });
        }); });
        it('should use the same salt if provided', function () { return __awaiter(void 0, void 0, void 0, function () {
            var token, result1, result2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        token = 'ghp_test_token_1234567890';
                        return [4 /*yield*/, service.deriveKey(token)];
                    case 1:
                        result1 = _a.sent();
                        return [4 /*yield*/, service.deriveKey(token, result1.salt)];
                    case 2:
                        result2 = _a.sent();
                        expect(result2.salt).toBe(result1.salt);
                        expect(result2.key).toBe(result1.key);
                        return [2 /*return*/];
                }
            });
        }); });
        it('should throw error for empty token', function () { return __awaiter(void 0, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, expect(service.deriveKey('')).rejects.toThrow('GitHub token is required')];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        }); });
        it('should derive deterministic key with same token and salt', function () { return __awaiter(void 0, void 0, void 0, function () {
            var token, salt, result1, result2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        token = 'ghp_test_token_1234567890';
                        salt = 'test_salt_base64';
                        return [4 /*yield*/, service.deriveKey(token, salt)];
                    case 1:
                        result1 = _a.sent();
                        return [4 /*yield*/, service.deriveKey(token, salt)];
                    case 2:
                        result2 = _a.sent();
                        expect(result1.key).toBe(result2.key);
                        expect(result1.salt).toBe(result2.salt);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    describe('calculateChecksum', function () {
        it('should calculate SHA-256 checksum', function () { return __awaiter(void 0, void 0, void 0, function () {
            var plaintext, checksum;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        plaintext = 'test data for checksum';
                        return [4 /*yield*/, service.calculateChecksum(plaintext)];
                    case 1:
                        checksum = _a.sent();
                        expect(checksum).toBeDefined();
                        expect(typeof checksum).toBe('string');
                        expect(checksum.length).toBeGreaterThan(0);
                        return [2 /*return*/];
                }
            });
        }); });
        it('should produce same checksum for same input', function () { return __awaiter(void 0, void 0, void 0, function () {
            var plaintext, checksum1, checksum2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        plaintext = 'test data for checksum';
                        return [4 /*yield*/, service.calculateChecksum(plaintext)];
                    case 1:
                        checksum1 = _a.sent();
                        return [4 /*yield*/, service.calculateChecksum(plaintext)];
                    case 2:
                        checksum2 = _a.sent();
                        expect(checksum1).toBe(checksum2);
                        return [2 /*return*/];
                }
            });
        }); });
        it('should produce different checksums for different inputs', function () { return __awaiter(void 0, void 0, void 0, function () {
            var plaintext1, plaintext2, checksum1, checksum2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        plaintext1 = 'test data 1';
                        plaintext2 = 'test data 2';
                        return [4 /*yield*/, service.calculateChecksum(plaintext1)];
                    case 1:
                        checksum1 = _a.sent();
                        return [4 /*yield*/, service.calculateChecksum(plaintext2)];
                    case 2:
                        checksum2 = _a.sent();
                        expect(checksum1).not.toBe(checksum2);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    describe('singleton instance', function () {
        it('should export a singleton instance', function () { return __awaiter(void 0, void 0, void 0, function () {
            var encryptionService;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, Promise.resolve().then(function () { return require('../encryption-service'); })];
                    case 1:
                        encryptionService = (_a.sent()).encryptionService;
                        expect(encryptionService).toBeDefined();
                        expect(encryptionService).toBeInstanceOf(encryption_service_1.EncryptionService);
                        return [2 /*return*/];
                }
            });
        }); });
    });
});
