package com.interviewprep.backend.repository;

import com.interviewprep.backend.entity.SheetEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SheetRepository extends JpaRepository<SheetEntity, String> {
    List<SheetEntity> findByUserId(String userId);
}
