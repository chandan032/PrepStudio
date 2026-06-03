package com.interviewprep.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api")
public class ApiController {

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${enable.dev.login:false}")
    private boolean enableDevLogin;

    @Value("${dev.user.id:dev-user-123}")
    private String devUserId;

    @Value("${dev.user.email:dev@example.com}")
    private String devUserEmail;

    @Value("${dev.user.name:Developer Mode}")
    private String devUserName;

    @Value("${rapidapi.key:}")
    private String rapidApiKey;

    @Value("${rapidapi.host:judge0-ce.p.rapidapi.com}")
    private String rapidApiHost;

    @Value("${code.engine:judge0}")
    private String codeEngine;

    @Value("${piston.url:http://piston:2000}")
    private String pistonUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    @GetMapping("/auth/dev-profile")
    public Map<String, Object> getDevProfile() {
        Map<String, Object> response = new HashMap<>();
        response.put("enabled", enableDevLogin);
        if (enableDevLogin) {
            Map<String, Object> user = new HashMap<>();
            user.put("uid", devUserId);
            user.put("email", devUserEmail);
            user.put("displayName", devUserName);
            user.put("photoURL", "https://api.dicebear.com/7.x/avataaars/svg?seed=dev");
            user.put("emailVerified", true);
            response.put("user", user);
        }
        return response;
    }

    @PostMapping("/ai/dsa-doubt")
    public ResponseEntity<?> dsaDoubt(@RequestBody Map<String, Object> request) {
        String code = (String) request.get("code");
        String problemDescription = (String) request.get("problemDescription");
        String userQuestion = (String) request.get("userQuestion");
        List<Map<String, Object>> history = (List<Map<String, Object>>) request.getOrDefault("history", new ArrayList<>());

        String systemInstruction = "You are a Socratic Interviewer for Data Structures and Algorithms. Your job is to provide giving hints, pointing out complexity issues, mapping problems, and helping with compilation/logic errors. DO NOT write the full solution for the user. Ask guiding questions to help them get to the solution.";
        String prompt = "Problem Description: " + problemDescription + "\n\nUser's Code:\n" + code + "\n\nUser's Question: " + userQuestion;

        return callGeminiApi(history, prompt, systemInstruction);
    }

    @PostMapping("/ai/parse-question")
    public ResponseEntity<?> parseQuestion(@RequestBody Map<String, Object> request) {
        String targetUrl = (String) request.get("url");
        String systemInstruction = "You are an expert at extracting coding problem details. Return ONLY a valid JSON object matching this schema: {\"title\": \"string\", \"description\": \"HTML string\", \"difficulty\": \"EASY\"|\"MEDIUM\"|\"HARD\", \"topics\": \"comma separated\", \"companies\": \"comma separated\", \"testCases\": [{\"input\": \"string\", \"expected\": \"string\"}]}. Do not include markdown formatting blocks like ```json. Just raw JSON.";
        String prompt = "Extract the problem details for the following URL: " + targetUrl + ". Use your knowledge of this problem to fill in the exact description, difficulty, topics, companies, and standard test cases.";
        
        return callGeminiApi(new ArrayList<>(), prompt, systemInstruction);
    }

    @PostMapping("/ai/system-design")
    public ResponseEntity<?> systemDesign(@RequestBody Map<String, Object> request) {
        String userQuestion = (String) request.get("userQuestion");
        List<Map<String, Object>> history = (List<Map<String, Object>>) request.getOrDefault("history", new ArrayList<>());

        String systemInstruction = "You are 'System Sage', an Expert System Design Architect. Your job is to help the user design scalable systems, explain architectural tradeoffs (like Redis vs Memcached, SQL vs NoSQL), discuss CAP theorem, and guide them in building robust architectures. Provide clear, concise, and structured advice in Markdown format.";
        
        return callGeminiApi(history, userQuestion, systemInstruction);
    }

    @PostMapping("/execute")
    public ResponseEntity<?> executeCode(@RequestBody Map<String, Object> request) {
        if ("local".equalsIgnoreCase(codeEngine)) {
            return executeWithLocal(request);
        } else if ("piston".equalsIgnoreCase(codeEngine)) {
            return executeWithPiston(request);
        } else {
            return executeWithJudge0(request);
        }
    }

    private ResponseEntity<?> executeWithLocal(Map<String, Object> request) {
        try {
            // Replace pistonUrl with executor url (reusing the pistonUrl env var or defaulting)
            String url = pistonUrl.replace("piston", "executor") + "/execute";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            return ResponseEntity.status(response.getStatusCode()).body(response.getBody());
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Collections.singletonMap("error", "Local Code execution failed: " + e.getMessage()));
        }
    }

    private ResponseEntity<?> executeWithPiston(Map<String, Object> request) {
        try {
            String url = pistonUrl + "/api/v2/execute";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            int langId = (int) request.get("languageId");
            String lang = "javascript";
            switch (langId) {
                case 63: lang = "javascript"; break;
                case 74: lang = "typescript"; break;
                case 62: lang = "java"; break;
                case 71: lang = "python"; break;
                case 54: lang = "c++"; break;
            }

            Map<String, Object> body = new HashMap<>();
            body.put("language", lang);
            body.put("version", "*");
            
            Map<String, Object> file = new HashMap<>();
            file.put("content", request.get("sourceCode"));
            body.put("files", Collections.singletonList(file));
            
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            
            Map<String, Object> respBody = response.getBody();
            if (respBody != null) {
                Map<String, Object> judge0Format = new HashMap<>();
                
                Map<String, Object> compile = (Map<String, Object>) respBody.get("compile");
                if (compile != null && compile.containsKey("stderr") && compile.get("stderr") != null && !((String)compile.get("stderr")).isEmpty()) {
                    judge0Format.put("compile_output", compile.get("stderr"));
                }
                
                Map<String, Object> run = (Map<String, Object>) respBody.get("run");
                if (run != null) {
                    judge0Format.put("stdout", run.get("stdout"));
                    judge0Format.put("stderr", run.get("stderr"));
                    
                    Map<String, Object> status = new HashMap<>();
                    int code = run.containsKey("code") ? ((Number) run.get("code")).intValue() : 0;
                    if (code == 0 && (compile == null || ((Number)compile.getOrDefault("code", 0)).intValue() == 0)) {
                        status.put("id", 3);
                        status.put("description", "Accepted");
                    } else {
                        status.put("id", 4);
                        status.put("description", "Error");
                    }
                    judge0Format.put("status", status);
                }
                return ResponseEntity.status(response.getStatusCode()).body(judge0Format);
            }
            return ResponseEntity.status(response.getStatusCode()).body(Collections.singletonMap("error", "Empty response from Piston"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Collections.singletonMap("error", "Piston Code execution failed: " + e.getMessage()));
        }
    }

    private ResponseEntity<?> executeWithJudge0(Map<String, Object> request) {
        if (rapidApiKey == null || rapidApiKey.isEmpty()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Collections.singletonMap("error", "RapidAPI Key (Judge0) is not configured in the backend."));
        }

        try {
            String url = "https://" + rapidApiHost + "/submissions?base64_encoded=true&wait=true";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("x-rapidapi-key", rapidApiKey);
            headers.set("x-rapidapi-host", rapidApiHost);

            Map<String, Object> body = new HashMap<>();
            String sourceCode = (String) request.get("sourceCode");
            if (sourceCode != null) {
                body.put("source_code", Base64.getEncoder().encodeToString(sourceCode.getBytes(StandardCharsets.UTF_8)));
            }
            body.put("language_id", request.get("languageId"));
            
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            
            Map<String, Object> respBody = response.getBody();
            if (respBody != null) {
                String[] fieldsToDecode = {"stdout", "stderr", "compile_output", "message"};
                for (String field : fieldsToDecode) {
                    if (respBody.containsKey(field) && respBody.get(field) != null) {
                        try {
                            String base64Val = (String) respBody.get(field);
                            // Judge0 sometimes adds newlines to base64, so clean it
                            base64Val = base64Val.replaceAll("\\s", "");
                            String decoded = new String(Base64.getDecoder().decode(base64Val), StandardCharsets.UTF_8);
                            respBody.put(field, decoded);
                        } catch (Exception ex) {
                            // Ignore decoding errors if the field happens to not be valid base64
                        }
                    }
                }
            }
            
            return ResponseEntity.status(response.getStatusCode()).body(respBody);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Collections.singletonMap("error", "Judge0 Code execution failed: " + e.getMessage()));
        }
    }

    private ResponseEntity<?> callGeminiApi(List<Map<String, Object>> history, String userPrompt, String systemInstructionText) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + geminiApiKey;

            Map<String, Object> requestBody = new HashMap<>();

            // Build system instruction
            Map<String, Object> sysInst = new HashMap<>();
            sysInst.put("parts", Collections.singletonList(Collections.singletonMap("text", systemInstructionText)));
            requestBody.put("systemInstruction", sysInst);

            // Build contents
            List<Map<String, Object>> contents = new ArrayList<>();
            for (Map<String, Object> msg : history) {
                Map<String, Object> content = new HashMap<>();
                String role = "ai".equals(msg.get("role")) ? "model" : (String) msg.get("role");
                content.put("role", role);
                content.put("parts", Collections.singletonList(Collections.singletonMap("text", msg.get("content"))));
                contents.add(content);
            }

            Map<String, Object> userContent = new HashMap<>();
            userContent.put("role", "user");
            userContent.put("parts", Collections.singletonList(Collections.singletonMap("text", userPrompt)));
            contents.add(userContent);

            requestBody.put("contents", contents);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            Map<String, Object> responseBody = response.getBody();

            if (responseBody != null && responseBody.containsKey("candidates")) {
                List<Map<String, Object>> candidates = (List<Map<String, Object>>) responseBody.get("candidates");
                if (!candidates.isEmpty()) {
                    Map<String, Object> candidate = candidates.get(0);
                    Map<String, Object> content = (Map<String, Object>) candidate.get("content");
                    List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
                    if (!parts.isEmpty()) {
                        String text = (String) parts.get(0).get("text");
                        return ResponseEntity.ok(Collections.singletonMap("response", text));
                    }
                }
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Collections.singletonMap("error", "Empty response from Gemini"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Collections.singletonMap("error", e.getMessage() != null ? e.getMessage() : "Internal Server Error"));
        }
    }
}
