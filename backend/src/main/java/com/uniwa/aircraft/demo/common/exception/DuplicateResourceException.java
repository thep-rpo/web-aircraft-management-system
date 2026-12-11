package com.uniwa.aircraft.demo.common.exception;

public class DuplicateResourceException extends RuntimeException {
	private static final long serialVersionUID = 1L;
	
	private final String errorCode;

    public DuplicateResourceException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}