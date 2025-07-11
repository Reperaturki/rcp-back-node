"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdmin = isAdmin;
const errorHandler_1 = require("../errors/errorHandler");
function isAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return next(new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "Access denied"));
    }
    next();
}
