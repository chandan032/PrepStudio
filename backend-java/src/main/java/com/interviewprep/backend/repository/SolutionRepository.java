package com.interviewprep.backend.repository;

import com.interviewprep.backend.entity.SolutionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SolutionRepository extends JpaRepository<SolutionEntity, String> {
    List<SolutionEntity> findByUserId(String userId);
    Optional<SolutionEntity> findByQuestionIdAndUserId(String questionId, String userId);
}
