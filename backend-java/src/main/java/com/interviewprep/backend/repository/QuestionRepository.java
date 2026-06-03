package com.interviewprep.backend.repository;

import com.interviewprep.backend.entity.QuestionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuestionRepository extends JpaRepository<QuestionEntity, String> {
    List<QuestionEntity> findByUserId(String userId);
}
