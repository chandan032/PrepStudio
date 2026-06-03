package com.interviewprep.backend.controller;

import com.interviewprep.backend.entity.SheetEntity;
import com.interviewprep.backend.repository.SheetRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/data/sheets")
public class SheetController {

    private final SheetRepository sheetRepository;

    public SheetController(SheetRepository sheetRepository) {
        this.sheetRepository = sheetRepository;
    }

    @GetMapping("/{userId}")
    public List<SheetEntity> getSheets(@PathVariable String userId) {
        return sheetRepository.findByUserId(userId);
    }

    @PostMapping
    public ResponseEntity<SheetEntity> createSheet(@RequestBody Map<String, Object> body) {
        SheetEntity s = new SheetEntity();
        s.setId(UUID.randomUUID().toString());
        s.setUserId((String) body.get("userId"));
        s.setName((String) body.get("name"));
        s.setCreatedAt(new Date().toInstant().toString());
        return ResponseEntity.ok(sheetRepository.save(s));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateSheet(@PathVariable String id, @RequestBody Map<String, Object> body) {
        Optional<SheetEntity> opt = sheetRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        SheetEntity s = opt.get();
        if (body.containsKey("name")) s.setName((String) body.get("name"));
        return ResponseEntity.ok(sheetRepository.save(s));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSheet(@PathVariable String id) {
        sheetRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
