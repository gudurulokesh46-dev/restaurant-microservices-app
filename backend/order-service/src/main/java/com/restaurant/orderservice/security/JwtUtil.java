package com.restaurant.orderservice.security;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import javax.crypto.SecretKey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;

@Component
public class JwtUtil {

    private static final Logger log = LoggerFactory.getLogger(JwtUtil.class);

    private final List<SecretKey> keys = new ArrayList<>();

    public JwtUtil(@Value("${jwt.secret}") String secret) {
        // 1) Base64-decoded form (most common)
        try {
            byte[] decoded = Decoders.BASE64.decode(secret);
            if (decoded.length >= 32) {
                keys.add(Keys.hmacShaKeyFor(decoded));
            }
        } catch (Exception ignored) {
            // not valid Base64, skip
        }
        // 2) raw text form
        byte[] raw = secret.getBytes(StandardCharsets.UTF_8);
        if (raw.length >= 32) {
            keys.add(Keys.hmacShaKeyFor(raw));
        }
    }

    public Claims extractClaims(String token) {
        SignatureException lastSignatureError = null;
        for (SecretKey key : keys) {
            try {
                return Jwts.parser()
                        .verifyWith(key)
                        .build()
                        .parseSignedClaims(token)
                        .getPayload();
            } catch (ExpiredJwtException e) {
                throw e;                       // signature was fine, token just expired
            } catch (SignatureException e) {
                lastSignatureError = e;        // try the next key form
            }
        }
        if (lastSignatureError != null) {
            throw lastSignatureError;
        }
        throw new IllegalStateException("No usable JWT signing key configured");
    }

    public boolean isValid(String token) {
        try {
            extractClaims(token);
            return true;
        } catch (Exception e) {
            log.warn("JWT rejected: {} - {}", e.getClass().getSimpleName(), e.getMessage());
            return false;
        }
    }

    public String extractEmail(String token) {
        return extractClaims(token).getSubject();
    }

    public String extractRole(String token) {
        Object role = extractClaims(token).get("role");
        return role == null ? null : role.toString();
    }
}