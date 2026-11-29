package com.restaurant.orderservice.security;

import java.io.IOException;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);

    private final JwtUtil jwtUtil;

    public JwtAuthFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {

        String header = request.getHeader("Authorization");
        boolean api = request.getRequestURI().startsWith("/api/")
                && !"OPTIONS".equals(request.getMethod());

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);

            if (jwtUtil.isValid(token)) {
                Claims claims = jwtUtil.extractClaims(token);

                String email = claims.getSubject();
                Object roleClaim = claims.get("role");
                Object idClaim = claims.get("userId");

                // TEMPORARY DEBUG LINE: remove once the 401 is solved. The token itself is never logged.
                if (api) {
                    log.info("AUTHDEBUG {} {} -> token accepted: email={} role={} userId={}",
                            request.getMethod(), request.getRequestURI(), email, roleClaim, idClaim);
                }

                List<SimpleGrantedAuthority> authorities = List.of();
                if (roleClaim != null && !roleClaim.toString().isBlank()) {
                    String r = roleClaim.toString().toUpperCase();
                    if (!r.startsWith("ROLE_")) {
                        r = "ROLE_" + r;
                    }
                    authorities = List.of(new SimpleGrantedAuthority(r));
                }

                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(email, null, authorities);

                // The controller reads the logged-in user's id from here.
                if (idClaim != null) {
                    auth.setDetails(Long.valueOf(idClaim.toString()));
                }

                SecurityContextHolder.getContext().setAuthentication(auth);
            } else if (api) {
                log.warn("AUTHDEBUG {} {} -> token present but REJECTED",
                        request.getMethod(), request.getRequestURI());
            }
        } else if (api) {
            log.warn("AUTHDEBUG {} {} -> NO Bearer token on this request",
                    request.getMethod(), request.getRequestURI());
        }

        chain.doFilter(request, response);
    }
}