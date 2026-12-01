package com.s6121.parkinglot.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

//This is a custom API key authentication filter in Spring Boot.
//Its job is:
//“Before any request reaches your controller, check if the client sent the correct API key.”
//If the key is missing or wrong → block the request with 401 Unauthorized.
@Component
public class ApiKeyFilter extends OncePerRequestFilter {

    @Value("${api.key:demo-key-2026}")
    private String apiKey;


    @Override
    protected void doFilterInternal ( HttpServletRequest request, HttpServletResponse response, FilterChain filterChain ) throws ServletException, IOException {

        String path = request.getRequestURI();

        if(path.startsWith("/h2-console") ||
           path.startsWith("/swagger-ui") ||
           path.startsWith("/v3/api-docs")){
            filterChain.doFilter(request, response);
            return;
        }

        String requestKey = request.getHeader("X-API-Key");

        if(!apiKey.equals(requestKey)){
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"message\": \"Invalid or missing API Key\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }
}
