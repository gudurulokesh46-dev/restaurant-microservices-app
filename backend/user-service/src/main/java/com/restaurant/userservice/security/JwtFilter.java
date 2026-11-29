package com.restaurant.userservice.security;

import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    public JwtFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        SecurityContextHolder.clearContext();

        // No token: continue, Spring Security decides if the endpoint is public
        if (authHeader == null) {
            filterChain.doFilter(request, response);
            return;
        }

        if (!authHeader.startsWith("Bearer ")
                || authHeader.substring(7).isBlank()) {
            unauthorized(response, "Invalid Authorization header");
            return;
        }

        String token = authHeader.substring(7).trim();

        try {
            if (!jwtUtil.isTokenValid(token)) {
                unauthorized(response, "Invalid or expired token");
                return;
            }

            String email = jwtUtil.extractEmail(token);
            String rawRole = jwtUtil.extractRole(token);

            if (email == null || rawRole == null) {
                unauthorized(response, "Invalid token claims");
                return;
            }

            String role = rawRole
                    .replaceFirst("^ROLE_", "")
                    .toUpperCase(Locale.ROOT);

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            email,
                            null,
                            Collections.singletonList(
                                    new SimpleGrantedAuthority("ROLE_" + role)
                            )
                    );

            SecurityContextHolder.getContext().setAuthentication(authentication);

        } catch (Exception e) {
            // Malformed, expired or badly signed tokens throw from the JWT library
            SecurityContextHolder.clearContext();
            unauthorized(response, "Invalid or expired token");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void unauthorized(HttpServletResponse response, String message)
            throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.getWriter().write("{\"error\":\"" + message + "\"}");
    }
}