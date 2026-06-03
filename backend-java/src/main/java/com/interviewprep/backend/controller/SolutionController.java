package com.interviewprep.backend.controller;

import com.interviewprep.backend.entity.SolutionEntity;
import com.interviewprep.backend.repository.SolutionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/data/solutions")
public class SolutionController {

    private final SolutionRepository solutionRepository;

    public SolutionController(SolutionRepository solutionRepository) {
        this.solutionRepository = solutionRepository;
    }

    @GetMapping("/{userId}")
    public List<SolutionEntity> getSolutions(@PathVariable String userId) {
        return solutionRepository.findByUserId(userId);
    }

    @PostMapping
    public ResponseEntity<SolutionEntity> saveSolution(@RequestBody Map<String, Object> body) {
        String questionId = (String) body.get("questionId");
        String userId = (String) body.get("userId");

        // Upsert: find existing solution for this questionId+userId or create new
        Optional<SolutionEntity> existing = solutionRepository.findByQuestionIdAndUserId(questionId, userId);
        SolutionEntity s = existing.orElseGet(SolutionEntity::new);

        if (s.getId() == null) {
            s.setId((String) body.getOrDefault("id", UUID.randomUUID().toString()));
            s.setCreatedAt(new Date().toInstant().toString());
        }
        s.setUserId(userId);
        s.setQuestionId(questionId);
        if (body.containsKey("code")) s.setCode((String) body.get("code"));
        if (body.containsKey("language")) s.setLanguage((String) body.get("language"));
        if (body.containsKey("notes")) s.setNotes((String) body.get("notes"));
        if (body.containsKey("timeComplexity")) s.setTimeComplexity((String) body.get("timeComplexity"));
        if (body.containsKey("spaceComplexity")) s.setSpaceComplexity((String) body.get("spaceComplexity"));
        if (body.containsKey("drawing")) s.setDrawing((String) body.get("drawing"));
        s.setUpdatedAt(new Date().toInstant().toString());

        return ResponseEntity.ok(solutionRepository.save(s));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSolution(@PathVariable String id) {
        solutionRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
