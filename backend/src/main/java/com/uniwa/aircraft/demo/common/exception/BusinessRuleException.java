package com.uniwa.aircraft.demo.common.exception;

// Thrown when a request is well-formed but breaks a business rule (e.g. insufficient budget)
public class BusinessRuleException extends RuntimeException {
	private static final long serialVersionUID = 1L;

	private final String errorCode;

    public BusinessRuleException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
