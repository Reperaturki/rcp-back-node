"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdminOrReader = isAdminOrReader;
const errorHandler_1 = require("../errors/errorHandler");
const database_1 = require("../config/database");
function isAdminOrReader(req, res, next) {
    return __awaiter(this, void 0, void 0, function* () {
        if (!req.user || req.user.role !== "admin") {
            // Check if it is reader
            const readerId = req.headers["x-reader-id"];
            if (!readerId)
                return next(new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "Access denied"));
            const reader = yield database_1.prisma.cardReader.findUnique({
                where: { deletedAt: null, id: readerId },
            });
            if (!reader)
                return next(new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "Access denied"));
        }
        next();
    });
}
