package com.uniwa.aircraft.demo.common.exception;

import java.util.Map;

public record ApiErrorResponse(
        String errorCode,
        String message,
        Map<String, String> details
) {
}