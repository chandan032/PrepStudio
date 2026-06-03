package com.interviewprep.backend.repository;

import com.interviewprep.backend.entity.SystemDesignNoteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SystemDesignNoteRepository extends JpaRepository<SystemDesignNoteEntity, String> {
    List<SystemDesignNoteEntity> findByUserId(String userId);
}
