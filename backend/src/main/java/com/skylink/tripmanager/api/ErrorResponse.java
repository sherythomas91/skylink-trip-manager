package com.skylink.tripmanager.api;

import java.time.Instant;

/** Structured error body. Never contains tokens, stack traces or validation internals. */
public record ErrorResponse(Instant timestamp, int status, String error, String message, String path) {}
