package com.interviewprep.backend.controller;

import com.interviewprep.backend.entity.SystemDesignNoteEntity;
import com.interviewprep.backend.repository.SystemDesignNoteRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/data/system-design-notes")
public class SystemDesignNoteController {

    private final SystemDesignNoteRepository noteRepository;

    public SystemDesignNoteController(SystemDesignNoteRepository noteRepository) {
        this.noteRepository = noteRepository;
    }

    @GetMapping("/{userId}")
    public List<SystemDesignNoteEntity> getNotes(@PathVariable String userId) {
        return noteRepository.findByUserId(userId);
    }

    @PostMapping
    public ResponseEntity<SystemDesignNoteEntity> createNote(@RequestBody Map<String, Object> body) {
        SystemDesignNoteEntity n = new SystemDesignNoteEntity();
        n.setId(UUID.randomUUID().toString());
        n.setUserId((String) body.get("userId"));
        n.setTitle((String) body.getOrDefault("title", ""));
        n.setTopic((String) body.getOrDefault("topic", ""));
        n.setContent((String) body.getOrDefault("content", ""));
        n.setDrawing((String) body.getOrDefault("drawing", null));
        n.setCreatedAt(new Date().toInstant().toString());
        n.setUpdatedAt(new Date().toInstant().toString());
        return ResponseEntity.ok(noteRepository.save(n));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateNote(@PathVariable String id, @RequestBody Map<String, Object> body) {
        Optional<SystemDesignNoteEntity> opt = noteRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        SystemDesignNoteEntity n = opt.get();
        if (body.containsKey("title")) n.setTitle((String) body.get("title"));
        if (body.containsKey("topic")) n.setTopic((String) body.get("topic"));
        if (body.containsKey("content")) n.setContent((String) body.get("content"));
        if (body.containsKey("drawing")) n.setDrawing((String) body.get("drawing"));
        n.setUpdatedAt(new Date().toInstant().toString());
        return ResponseEntity.ok(noteRepository.save(n));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNote(@PathVariable String id) {
        noteRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
