package com.interviewprep.backend.controller;

import com.interviewprep.backend.entity.QuestionEntity;
import com.interviewprep.backend.entity.TestCase;
import com.interviewprep.backend.repository.QuestionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/data/questions")
public class QuestionController {

    private final QuestionRepository questionRepository;

    public QuestionController(QuestionRepository questionRepository) {
        this.questionRepository = questionRepository;
    }

    @GetMapping("/{userId}")
    public List<QuestionEntity> getQuestions(@PathVariable String userId) {
        return questionRepository.findByUserId(userId);
    }

    @PostMapping
    public ResponseEntity<QuestionEntity> createQuestion(@RequestBody Map<String, Object> body) {
        QuestionEntity q = new QuestionEntity();
        q.setId(UUID.randomUUID().toString());
        q.setUserId((String) body.get("userId"));
        q.setTitle((String) body.get("title"));
        q.setDescription((String) body.getOrDefault("description", ""));
        q.setUrl((String) body.getOrDefault("url", ""));
        q.setDifficulty((String) body.getOrDefault("difficulty", "MEDIUM"));
        q.setStatus((String) body.getOrDefault("status", "PENDING"));
        q.getTopicIds().addAll(toStringList(body.get("topicIds")));
        q.getCompanies().addAll(toStringList(body.get("companies")));
        q.setSheetId((String) body.getOrDefault("sheetId", null));
        q.setCreatedAt(new Date().toInstant().toString());
        q.setUpdatedAt(new Date().toInstant().toString());

        List<Map<String, String>> testCaseMaps = (List<Map<String, String>>) body.getOrDefault("testCases", new ArrayList<>());
        List<TestCase> testCases = new ArrayList<>();
        for (Map<String, String> tc : testCaseMaps) {
            testCases.add(new TestCase(tc.get("input"), tc.get("expected")));
        }
        q.setTestCases(testCases);

        return ResponseEntity.ok(questionRepository.save(q));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateQuestion(@PathVariable String id, @RequestBody Map<String, Object> body) {
        Optional<QuestionEntity> opt = questionRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        QuestionEntity q = opt.get();
        if (body.containsKey("title")) q.setTitle((String) body.get("title"));
        if (body.containsKey("description")) q.setDescription((String) body.get("description"));
        if (body.containsKey("url")) q.setUrl((String) body.get("url"));
        if (body.containsKey("difficulty")) q.setDifficulty((String) body.get("difficulty"));
        if (body.containsKey("status")) q.setStatus((String) body.get("status"));
        if (body.containsKey("topicIds")) {
            q.getTopicIds().clear();
            q.getTopicIds().addAll(toStringList(body.get("topicIds")));
        }
        if (body.containsKey("companies")) {
            q.getCompanies().clear();
            q.getCompanies().addAll(toStringList(body.get("companies")));
        }
        if (body.containsKey("sheetId")) q.setSheetId((String) body.get("sheetId"));
        if (body.containsKey("testCases")) {
            List<Map<String, String>> testCaseMaps = (List<Map<String, String>>) body.get("testCases");
            List<TestCase> testCases = new ArrayList<>();
            for (Map<String, String> tc : testCaseMaps) {
                testCases.add(new TestCase(tc.get("input"), tc.get("expected")));
            }
            q.getTestCases().clear();
            q.getTestCases().addAll(testCases);
        }
        q.setUpdatedAt(new Date().toInstant().toString());

        return ResponseEntity.ok(questionRepository.save(q));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteQuestion(@PathVariable String id) {
        questionRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    @SuppressWarnings("unchecked")
    private List<String> toStringList(Object obj) {
        if (obj instanceof List) return (List<String>) obj;
        return new ArrayList<>();
    }
}
