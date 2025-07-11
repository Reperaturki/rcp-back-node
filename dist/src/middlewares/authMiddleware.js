"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAuthenticated = isAuthenticated;
const errorHandler_1 = require("../errors/errorHandler");
const errorHandler_2 = require("../errors/errorHandler");
function isAuthenticated(req, res, next) {
    // console.log(req);
    if (!req.user) {
        next(new errorHandler_1.AppError(errorHandler_2.ErrorNames.AUTHENTICATION_ERROR, 401, "User not authenticated"));
        return;
    }
    next();
}
